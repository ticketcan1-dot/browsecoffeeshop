import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import dbConnect from '@/lib/db';
import { HttpError, requireManager, siteOrigin } from '@/lib/api';
import Table from '@/models/Table';
import TableCards from '@/components/admin/TableCards';

export const metadata = { title: 'QR codes des tables' };

export default async function PrintPage() {
    await dbConnect();
    let found;
    try {
        found = await requireManager();
    } catch (error) {
        if (error instanceof HttpError) redirect('/admin');
        throw error;
    }
    const tables = await Table.find({ restaurant: found.restaurantId }).lean();
    return <TableCards origin={siteOrigin(await headers())} tables={tables.map((t) => t.number).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))} />;
}
