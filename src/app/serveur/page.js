import dbConnect, { canSignIn } from '@/lib/db';
import { auth } from '@/auth';
import { HttpError, requireStaff } from '@/lib/api';
import { readCode } from '@/lib/code-text';
import Table from '@/models/Table';
import Door from '@/components/staff/Door';
import Waiter from '@/components/staff/Waiter';

export default async function StaffPage({ searchParams }) {
    if (!canSignIn()) return null; // the layout leads to the page that explains it
    const code = readCode((await searchParams).c);
    await dbConnect();
    let staff;
    try {
        staff = await requireStaff();
    } catch (error) {
        if (!(error instanceof HttpError)) throw error;
        return <Door ticket={code} removed={(await auth()) ? error.message : null} />;
    }
    const tables = await Table.find({ restaurant: staff.restaurantId }).lean();
    return (
        <Waiter
            name={staff.user.name}
            manager={'superadmin' in staff}
            code={code}
            tables={tables.map((t) => t.number).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))}
        />
    );
}
