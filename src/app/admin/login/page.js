import { redirect } from 'next/navigation';
import { auth } from '@/auth';
import { Connect, Login } from '@/components/admin/Gate';

const NEEDED = ['MONGODB_URI', 'AUTH_SECRET', 'ADMIN_EMAIL', 'ADMIN_PASSWORD'];

export default async function LoginPage({ searchParams }) {
    const { next, email } = await searchParams;
    if (!process.env.MONGODB_URI || !process.env.AUTH_SECRET) return <Connect missing={NEEDED.filter((name) => !process.env[name])} />;
    // Only addresses of this site are accepted
    const target = typeof next === 'string' && /^\/(?![/\\])/.test(next) ? next : '/admin';
    const role = (await auth())?.user?.role;
    if (role === 'manager' || role === 'superadmin') redirect(target);
    return <Login next={target} email={typeof email === 'string' ? email : ''} />;
}
