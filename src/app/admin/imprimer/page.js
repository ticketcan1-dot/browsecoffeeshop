import { headers } from 'next/headers';
import { redirect } from 'next/navigation';
import dbConnect from '@/lib/db';
import { HttpError, requireManager, siteOrigin } from '@/lib/api';
import { badgeState, managerBadge, managerLink, staffBadge, staffLink, staffPin } from '@/lib/badges';
import StaffMember from '@/models/StaffMember';
import Table from '@/models/Table';
import AccessCards from '@/components/admin/AccessCards';
import TableCards from '@/components/admin/TableCards';

export const metadata = { title: 'Cartes à imprimer' };

export default async function PrintPage({ searchParams }) {
    const { carte } = await searchParams; // nothing: the tables | "equipe" | "moi" | a waiter's id
    await dbConnect();
    let found;
    try {
        found = await requireManager();
    } catch (error) {
        if (error instanceof HttpError) redirect('/admin');
        throw error;
    }
    const origin = siteOrigin(await headers());
    if (carte === 'moi') {
        const state = badgeState(found);
        if (!state.active) redirect('/admin/reglages');
        const code = managerBadge(state.id, state.version);
        return <AccessCards back="/admin/reglages" cards={[{ id: 'moi', name: found.user.name, role: 'responsable', link: managerLink(origin, code), barcode: code }]} />;
    }
    if (carte) {
        const members = (await StaffMember.find({ restaurant: found.restaurantId, isActive: true }).sort({ name: 1 })).filter((m) => carte === 'equipe' || m._id.toString() === carte);
        return <AccessCards back="/admin/salle" cards={members.map((m) => ({ id: m._id.toString(), name: m.name, role: 'espace serveur', link: staffLink(origin, staffBadge(m)), pin: staffPin(m) }))} />;
    }
    const tables = await Table.find({ restaurant: found.restaurantId }).lean();
    return <TableCards origin={origin} tables={tables.map((t) => t.number).sort((a, b) => a.localeCompare(b, 'fr', { numeric: true }))} />;
}
