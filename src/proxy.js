import { auth } from '@/auth';

export default auth((req) => {
    const { pathname, origin } = req.nextUrl;
    const role = req.auth?.user?.role;
    if (pathname.startsWith('/admin') && pathname !== '/admin/login' && role !== 'manager' && role !== 'superadmin') {
        return Response.redirect(new URL('/admin/login', origin));
    }
});

export const config = { matcher: ['/admin/:path*'] };
