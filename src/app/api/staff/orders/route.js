import { handler, ok, ordersOf, requireStaff } from '@/lib/api';
import Order from '@/models/Order';

// Orders of the last 18 hours (a whole service, even after midnight): a waiter only gets their own.
export const GET = handler(async () => {
    const staff = await requireStaff();
    const orders = await Order.find({ ...ordersOf(staff), createdAt: { $gt: new Date(Date.now() - 18 * 3600e3) } })
        .sort({ createdAt: -1 }).limit(300).lean();
    return ok({ orders, currency: staff.restaurant.currency });
});
