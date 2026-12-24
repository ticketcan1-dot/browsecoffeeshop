import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { canSignIn, missingSettings } from '@/lib/db';
import { Connect, Login } from '@/components/admin/Gate';

export default async function LoginPage({ searchParams }) {
    const { next, email } = await searchParams;
    if (!canSignIn()) return <Connect missing={missingSettings()} />;
    // Only addresses of this site are accepted
    const target = typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/admin';
    const role = (await auth())?.user?.role;
    if (role === 'manager' || role === 'superadmin') redirect(target);
    return <Login next={target} email={typeof email === 'string' ? email : ''} />;
}
