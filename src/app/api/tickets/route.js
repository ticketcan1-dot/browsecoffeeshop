import { handler, ok, publicRestaurant, siteOrigin, HttpError } from '@/lib/api';
import { cleanItems, priceItems } from '@/lib/pricing';
import { createTicket, ticketView } from '@/lib/tickets';
import { keyedHash } from '@/lib/codes';
import CartTicket from '@/models/CartTicket';
import Table from '@/models/Table';

// A whole café can share one connection: this only stops automated abuse.
const MAX_PER_HOUR = 400;

// The cart receives its code.
export const POST = handler(async (request) => {
    const body = await request.json();
    const items = cleanItems(body.items);

    const address = (request.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'local';
    const origin = keyedHash(`ip:${address}`);
    // Asked for at the same time: the customer waits less
    const [{ restaurant, access }, count] = await Promise.all([publicRestaurant(), CartTicket.countDocuments({ origin, createdAt: { $gt: new Date(Date.now() - 3600e3) } })]);
    if (!access.canOrder) throw new HttpError(403, 'Les commandes sont fermées pour le moment.', 'closed');
    if (count >= MAX_PER_HOUR) {
        throw new HttpError(429, 'Trop de paniers créés depuis cette connexion. Réessayez dans quelques minutes.');
    }

    const table = body.tableNumber ? String(body.tableNumber).slice(0, 20) : null;
    const tableNumber = table && await Table.exists({ restaurant: restaurant._id, number: table }) ? table : null;
    const [{ ticket, secret }, priced] = await Promise.all([createTicket({ restaurant: restaurant._id, items, tableNumber, origin }), priceItems(items, restaurant._id)]);
    return ok({ ...(await ticketView(ticket, restaurant.currency, priced)), secret, link: `${siteOrigin(request.headers)}/serveur?c=${ticket.code}` }, 201);
});
