import { handler, ok, requireStaff, assertId, HttpError } from '@/lib/api';
import { ORDER_STATUS } from '@/lib/site';
import Order from '@/models/Order';

export const PATCH = handler(async (request, { params }) => {
    const { restaurantId } = await requireStaff();
    const { id } = await params;
    assertId(id);
    const { status } = await request.json();
    if (!Object.hasOwn(ORDER_STATUS, status)) throw new HttpError(400, 'Statut inconnu.');
    const order = await Order.findOneAndUpdate({ _id: id, restaurant: restaurantId }, { $set: { status } }, { returnDocument: 'after' });
    if (!order) throw new HttpError(404, 'Commande introuvable.');
    return ok(order);
});
