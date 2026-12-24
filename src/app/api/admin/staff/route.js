import { handler, ok, requireManager } from '@/lib/api';
import StaffMember from '@/models/StaffMember';

export const GET = handler(async () => {
    const { restaurantId } = await requireManager();
    return ok(await StaffMember.find({ restaurant: restaurantId }).sort({ name: 1 }).lean());
});

export const POST = handler(async (request) => {
    const { restaurantId } = await requireManager({ write: true });
    const { name } = await request.json();
    return ok(await StaffMember.create({ restaurant: restaurantId, name }), 201);
});
