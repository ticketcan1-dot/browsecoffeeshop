import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';

class SignInError extends CredentialsSignin {
    constructor(code) {
        super();
        this.code = code; // "pending" | "rejected" | "suspended" | "access" | "locked" | "staff"
    }
}

/** Sign-in helpers return the user, or the name of what went wrong. */
const found = (result) => {
    if (typeof result === 'string') throw new SignInError(result);
    return result;
};

// A waiter's phone stays connected; the manager's space asks who is there again every day.
const MANAGER_SESSION = 18 * 60 * 60 * 1000;

export const { handlers, auth, signIn, signOut } = NextAuth({
    trustHost: true,
    providers: [
        // Managers and super-admin: the same accounts as in the "restaurant" project
        Credentials({
            id: 'credentials',
            credentials: { email: { type: 'email' }, password: { type: 'password' } },
            async authorize(credentials) {
                const email = String(credentials?.email || '').trim().toLowerCase();
                const password = String(credentials?.password || '');
                if (!email || !password) return null;

                if (process.env.ADMIN_EMAIL && process.env.ADMIN_PASSWORD
                    && email === process.env.ADMIN_EMAIL.toLowerCase() && password === process.env.ADMIN_PASSWORD) {
                    return { id: 'superadmin', name: 'Administrateur', email, role: 'superadmin' };
                }

                const { default: dbConnect } = await import('@/lib/db');
                const { default: User } = await import('@/models/User');
                await dbConnect();
                const user = await User.findOne({ email }).select('+passwordHash');
                if (!user || !(await bcrypt.compare(password, user.passwordHash))) return null;
                if (user.status !== 'approved') throw new SignInError(user.status);
                return { id: user._id.toString(), name: user.name, email: user.email, role: user.role };
            },
        }),
        // Waiters: their name, then the six digits given by the manager
        Credentials({
            id: 'staff',
            credentials: { member: {}, pin: {} },
            async authorize({ member, pin }) {
                const { withPin } = await import('@/lib/sign-in');
                return found(await withPin(member, pin));
            },
        }),
        // Waiters and managers: the QR code or the barcode of their card
        Credentials({
            id: 'badge',
            credentials: { code: {}, space: {} },
            async authorize({ code, space }) {
                const { withBadge } = await import('@/lib/sign-in');
                return found(await withBadge(code, space));
            },
        }),
    ],
    pages: { signIn: '/admin/login' },
    session: { strategy: 'jwt', maxAge: 60 * 60 * 24 * 60 },
    callbacks: {
        jwt({ token, user }) {
            if (user) {
                token.role = user.role;
                token.sessionVersion = user.sessionVersion;
                token.badge = user.badge;
                token.until = user.role === 'staff' ? undefined : Date.now() + MANAGER_SESSION;
            }
            if (token.role !== 'staff' && !(token.until > Date.now())) return null;
            return token;
        },
        session({ session, token }) {
            session.user = { ...session.user, id: token.sub, role: token.role, sessionVersion: token.sessionVersion, badge: token.badge };
            return session;
        },
    },
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
});
