import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import dbConnect from '@/lib/db';
import { HttpError, requireManager } from '@/lib/api';
import { Refused, Setup } from '@/components/admin/Gate';
import Shell from '@/components/admin/Shell';

export default async function AdminLayout({ children }) {
    await dbConnect();
    let found;
    try {
        found = await requireManager();
    } catch (error) {
        if (!(error instanceof HttpError)) throw error;
        if (error.status === 401) redirect('/admin/login');
        const superadmin = (await auth())?.user?.role === 'superadmin';
        return error.code === 'setup' && superadmin ? <Setup /> : <Refused message={error.message} />;
    }
    const { user, restaurant, access } = found;
    return (
        <Shell name={user.name} cafe={restaurant.name} currency={restaurant.currency || 'DH'} access={{ canEdit: access.canEdit, live: access.live }}>
            {children}
        </Shell>
    );
}
