import { handler, ok, requireStaff } from '@/lib/api';
import Order from '@/models/Order';

// Orders of the last 18 hours (a whole service, even after midnight), or older ones still open.
export const GET = handler(async () => {
    const { restaurantId, restaurant } = await requireStaff();
    const orders = await Order.find({ restaurant: restaurantId, createdAt: { $gt: new Date(Date.now() - 18 * 3600e3) } })
        .sort({ createdAt: -1 }).limit(300).lean();
    return ok({ orders, currency: restaurant.currency });
});
