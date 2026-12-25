import { handler, ok, ordersOf, requireStaff, assertId, HttpError } from '@/lib/api';
import { ORDER_STATUS } from '@/lib/site';
import Order from '@/models/Order';

export const PATCH = handler(async (request, { params }) => {
    const staff = await requireStaff();
    const { id } = await params;
    assertId(id);
    const { status } = await request.json();
    if (!Object.hasOwn(ORDER_STATUS, status)) throw new HttpError(400, 'Statut inconnu.');
    const order = await Order.findOneAndUpdate({ ...ordersOf(staff), _id: id }, { $set: { status } }, { returnDocument: 'after' });
    if (!order) throw new HttpError(404, 'Commande introuvable.');
    return ok(order);
});
