import { handler, ok, publicRestaurant, siteOrigin, HttpError } from '@/lib/api';
import { cleanItems } from '@/lib/pricing';
import { openUntil, ownTicket, ticketView } from '@/lib/tickets';
import CartTicket from '@/models/CartTicket';

const view = async (ticket, restaurant, request) => ok({
    ...(await ticketView(ticket, restaurant.currency)),
    link: `${siteOrigin(request.headers)}/serveur?c=${ticket.code}`,
});

// The customer's phone follows its ticket: still open, validated, being prepared…
export const GET = handler(async (request, { params }) => {
    const { restaurant } = await publicRestaurant();
    return view(await ownTicket(restaurant._id, (await params).code, request), restaurant, request);
});

// The cart changed: the code stays the same.
export const PUT = handler(async (request, { params }) => {
    const { restaurant } = await publicRestaurant();
    const ticket = await ownTicket(restaurant._id, (await params).code, request);
    const items = cleanItems((await request.json()).items);
    const updated = await CartTicket.findOneAndUpdate(
        { _id: ticket._id, status: 'open' },
        { $set: { items, expiresAt: openUntil() }, $inc: { version: 1 } },
        { returnDocument: 'after' },
    );
    if (!updated) throw new HttpError(409, 'Cette commande vient d’être validée par votre serveur.', 'ordered');
    return view(updated, restaurant, request);
});
