import { getToken } from 'next-auth/jwt';

// The two ways in: e-mail and password, or the manager's own card
const OPEN = ['/admin/login', '/admin/acces'];

/**
 * The manager's space opens only for a manager who is signed in (the pages and the API check again).
 * The session is only read here, never renewed: a page still loading must not undo a sign-out.
 */
export default async function proxy(req) {
    const { pathname, origin } = req.nextUrl;
    if (OPEN.includes(pathname)) return;
    const secureCookie = req.cookies.getAll().some(({ name }) => name.startsWith('__Secure-authjs.session-token'));
    const token = await getToken({ req, secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'none', secureCookie }).catch(() => null);
    const manager = token?.role === 'manager' || token?.role === 'superadmin';
    if (!manager || !(token.until > Date.now())) return Response.redirect(new URL('/admin/login', origin));
}

export const config = { matcher: ['/admin/:path*'] };
