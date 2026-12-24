import dbConnect from '@/lib/db';
import { siteRestaurant } from '@/lib/api';
import Table from '@/models/Table';
import Orders from '@/components/admin/Orders';

export default async function OrdersPage() {
    await dbConnect();
    const cafe = await siteRestaurant();
    const tables = cafe ? await Table.find({ restaurant: cafe._id }).lean() : [];
    return <Orders tables={tables.map((t) => t.number).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))} />;
}
