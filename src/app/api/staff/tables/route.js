import { handler, ok, requireStaff } from '@/lib/api';
import Table from '@/models/Table';

export const GET = handler(async () => {
    const { user, restaurantId } = await requireStaff();
    const tables = await Table.find({ restaurant: restaurantId }).lean();
    return ok({
        name: user.name,
        tables: tables.map((t) => t.number).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true })),
    });
});
