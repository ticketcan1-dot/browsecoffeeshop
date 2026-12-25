import mongoose from 'mongoose';
import { handler, ok, requireStaff, HttpError } from '@/lib/api';
import { priceItems } from '@/lib/pricing';
import { trackedUntil } from '@/lib/tickets';
import { readCode } from '@/lib/codes';
import { CAFE_TIME_ZONE, TAKEAWAY } from '@/lib/site';
import CartTicket from '@/models/CartTicket';
import Order from '@/models/Order';
import Table from '@/models/Table';

async function find(restaurantId, params) {
    const ticket = await CartTicket.findOne({ restaurant: restaurantId, code: readCode((await params).code) });
    if (!ticket) throw new HttpError(404, 'Code inconnu ou expiré. Demandez au client de rouvrir son panier.');
    return ticket;
}

const alreadyDone = (ticket) => {
    const at = ticket.updatedAt.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', timeZone: CAFE_TIME_ZONE });
    return new HttpError(409, `Commande déjà validée${ticket.validatedBy ? ` par ${ticket.validatedBy}` : ''} à ${at}.`, 'ordered');
};

// The waiter scans the code: here is the cart.
export const GET = handler(async (request, { params }) => {
    const { restaurant, restaurantId } = await requireStaff();
    const ticket = await find(restaurantId, params);
    if (ticket.status === 'ordered') throw alreadyDone(ticket);
    const { lines, total } = await priceItems(ticket.items, restaurantId);
    return ok({ code: ticket.code, version: ticket.version, tableNumber: ticket.tableNumber, lines, total, currency: restaurant.currency });
});

// The waiter validates: the cart becomes an order, in the same place as the "restaurant" project's.
export const POST = handler(async (request, { params }) => {
    const { user, restaurant, restaurantId, waiter } = await requireStaff();
    const body = await request.json();
    const ticket = await find(restaurantId, params);
    if (ticket.status === 'ordered') throw alreadyDone(ticket);
    if (ticket.version !== body.version) throw new HttpError(409, 'Le client vient de modifier son panier. Vérifiez-le avant de valider.', 'changed');

    let tableNumber = null;
    if (!body.takeaway) {
        tableNumber = String(body.tableNumber || '').trim().slice(0, 20);
        if (!tableNumber) throw new HttpError(400, 'Choisissez une table, ou « À emporter ».');
        if (!await Table.exists({ restaurant: restaurantId, number: tableNumber })) throw new HttpError(400, 'Cette table n’existe pas.');
    }

    const { lines, total } = await priceItems(ticket.items, restaurantId);
    const available = lines.filter((l) => !l.unavailable);
    if (!available.length) throw new HttpError(400, 'Aucun produit de ce panier n’est disponible.');

    // Reserve the ticket first: two waiters can never create the same order twice.
    const orderId = new mongoose.Types.ObjectId();
    const reserved = await CartTicket.findOneAndUpdate(
        { _id: ticket._id, status: 'open', version: ticket.version },
        { $set: { status: 'ordered', order: orderId, validatedBy: user.name, expiresAt: trackedUntil() } },
    );
    if (!reserved) throw new HttpError(409, 'Le panier vient de changer. Scannez le code à nouveau.', 'changed');

    try {
        const order = await Order.create({
            _id: orderId,
            restaurant: restaurantId,
            items: available.map((l) => ({
                dish: l.dish, name: l.name, quantity: l.quantity, size: l.size || undefined,
                supplements: l.supplements.map(({ name, price }) => ({ name, price })), price: l.price,
            })),
            totalAmount: total,
            tableNumber,
            customerInfo: { name: String(body.customerName || '').trim().slice(0, 80), address: tableNumber ? `TABLE ${tableNumber}` : TAKEAWAY },
            code: ticket.code,
            servedBy: user.name,
            staff: waiter?._id,
            note: String(body.note || '').trim().slice(0, 200) || undefined,
        });
        return ok({ _id: order._id, code: ticket.code, tableNumber, total, currency: restaurant.currency }, 201);
    } catch (error) {
        await CartTicket.updateOne({ _id: ticket._id }, { $set: { status: 'open' }, $unset: { order: 1, validatedBy: 1 } });
        throw error;
    }
});
