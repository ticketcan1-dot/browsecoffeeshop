import { redirect } from 'next/navigation';
import dbConnect, { canSignIn, missingSettings } from '@/lib/db';
import { auth } from '@/auth';
import { requireManager } from '@/lib/api';
import { Connect, Login } from '@/components/admin/Gate';

export default async function LoginPage({ searchParams }) {
    const { next, email } = await searchParams;
    if (!canSignIn()) return <Connect missing={missingSettings()} />;
    // Only addresses of this site are accepted
    const target = typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/admin/tableau-de-bord';
    const role = (await auth())?.user?.role;
    let message = null;
    if (role === 'manager' || role === 'superadmin') {
        await dbConnect();
        // Only a card that was changed asks to sign in again: any other problem is explained inside
        const problem = await requireManager().then(() => null, (error) => error);
        if (problem?.status !== 401) redirect(target);
        message = problem.message;
    }
    return <Login next={target} email={typeof email === 'string' ? email : ''} message={message} />;
}
