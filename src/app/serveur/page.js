import dbConnect, { canSignIn } from '@/lib/db';
import { auth } from '@/auth';
import { HttpError, requireStaff, siteRestaurant } from '@/lib/api';
import { readCode } from '@/lib/code-text';
import StaffMember from '@/models/StaffMember';
import Table from '@/models/Table';
import Door, { Guest } from '@/components/staff/Door';
import Waiter from '@/components/staff/Waiter';

/** The names shown on the sign-in screen. */
async function team() {
    const cafe = await siteRestaurant();
    const members = cafe ? await StaffMember.find({ restaurant: cafe._id, isActive: true }).select('name').lean() : [];
    return members.map((m) => ({ id: m._id.toString(), name: m.name })).sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}

export default async function StaffPage({ searchParams }) {
    if (!canSignIn()) return null; // the layout leads to the page that explains it
    const { c, gerant, equipe } = await searchParams;
    const code = readCode(c);
    await dbConnect();
    let staff;
    try {
        staff = await requireStaff();
    } catch (error) {
        if (!(error instanceof HttpError)) throw error;
        const known = Boolean(await auth());
        if (code && !equipe && !known) return <Guest ticket={code} />;
        return <Door team={await team()} ticket={code} removed={known ? error.message : null} />;
    }
    // This space belongs to the waiters: a manager is asked before going on under their own name
    const manager = 'superadmin' in staff;
    if (manager && !gerant && !code) return <Door team={await team()} manager />;

    const tables = await Table.find({ restaurant: staff.restaurantId }).lean();
    return (
        <Waiter
            name={staff.user.name}
            manager={manager}
            code={code}
            tables={tables.map((t) => t.number).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))}
        />
    );
}
