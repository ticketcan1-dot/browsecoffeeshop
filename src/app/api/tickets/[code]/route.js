import { handler, ok, publicRestaurant, siteOrigin, HttpError } from '@/lib/api';
import { cleanItems, priceItems } from '@/lib/pricing';
import { openUntil, ownTicket, ticketView } from '@/lib/tickets';
import CartTicket from '@/models/CartTicket';
import Table from '@/models/Table';

const view = async (ticket, restaurant, request, priced) => ok({
    ...(await ticketView(ticket, restaurant.currency, priced)),
    link: `${siteOrigin(request.headers)}/serveur?c=${ticket.code}`,
});

// The customer's phone follows its ticket: still open, validated, being prepared…
export const GET = handler(async (request, { params }) => {
    const { restaurant } = await publicRestaurant();
    return view(await ownTicket(restaurant._id, (await params).code, request), restaurant, request);
});

// The cart changed: the code stays the same.
export const PUT = handler(async (request, { params }) => {
    const { code } = await params;
    const body = await request.json();
    const items = cleanItems(body.items);
    const table = body.tableNumber ? String(body.tableNumber).slice(0, 20) : null;
    const { restaurant } = await publicRestaurant();
    const [ticket, priced, known] = await Promise.all([
        ownTicket(restaurant._id, code, request), priceItems(items, restaurant._id), table && Table.exists({ restaurant: restaurant._id, number: table }),
    ]);
    const updated = await CartTicket.findOneAndUpdate(
        { _id: ticket._id, status: 'open' },
        { $set: { items, ...(known && { tableNumber: table }), expiresAt: openUntil() }, $inc: { version: 1 } },
        { returnDocument: 'after' },
    );
    if (!updated) throw new HttpError(409, 'Cette commande vient d’être validée par votre serveur.', 'ordered');
    return view(updated, restaurant, request, priced);
});
