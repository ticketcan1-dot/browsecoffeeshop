import CartTicket from '@/models/CartTicket';
import Order from '@/models/Order';
import { HttpError } from '@/lib/api';
import { priceItems } from '@/lib/pricing';
import { randomCode, randomSecret, sameSecret } from '@/lib/codes';

const HOUR = 60 * 60 * 1000;
export const openUntil = () => new Date(Date.now() + 6 * HOUR);
export const trackedUntil = () => new Date(Date.now() + 24 * HOUR);

/** Creates the cart's ticket with a short code not used by any other cart. */
export async function createTicket(data) {
    for (let attempt = 0; ; attempt++) {
        try {
            const secret = randomSecret();
            const ticket = await CartTicket.create({ ...data, code: randomCode(attempt < 6 ? 4 : 5), secret, expiresAt: openUntil() });
            return { ticket, secret };
        } catch (error) {
            if (error?.code !== 11000 || attempt > 9) throw error;
        }
    }
}

/** The customer's own ticket: the phone must know its secret. */
export async function ownTicket(restaurantId, code, request) {
    const ticket = await CartTicket.findOne({ restaurant: restaurantId, code: String(code).toUpperCase() }).select('+secret');
    if (!ticket || !sameSecret(ticket.secret, request.headers.get('x-ticket-secret'))) {
        throw new HttpError(404, 'Ce panier a expiré.', 'expired');
    }
    return ticket;
}

/** What the customer's phone needs to show its ticket. `priced`: its lines, when they have just been priced. */
export async function ticketView(ticket, currency, priced) {
    const base = { code: ticket.code, version: ticket.version, status: ticket.status, tableNumber: ticket.tableNumber };
    if (ticket.status === 'ordered') {
        const order = await Order.findById(ticket.order).lean();
        return {
            ...base,
            order: order && {
                status: order.status, tableNumber: order.tableNumber, total: order.totalAmount, createdAt: order.createdAt, servedBy: order.servedBy || '',
                lines: order.items.map((i) => ({ name: i.name, quantity: i.quantity, size: i.size?.name || '', supplements: (i.supplements || []).map((s) => s.name), price: i.price })),
            },
            currency,
        };
    }
    const { lines, total } = priced || await priceItems(ticket.items, ticket.restaurant);
    return { ...base, lines, total, currency };
}
