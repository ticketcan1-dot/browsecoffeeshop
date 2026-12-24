import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';

class SignInError extends CredentialsSignin {
    constructor(code) {
        super();
        this.code = code; // "pending" | "rejected" | "suspended" | "access"
    }
}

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
        // Waiters: a one-time code given by the manager connects their phone
        Credentials({
            id: 'staff',
            credentials: { code: {} },
            async authorize(credentials) {
                const { default: dbConnect } = await import('@/lib/db');
                const { default: StaffMember } = await import('@/models/StaffMember');
                const { keyedHash, readCode } = await import('@/lib/codes');
                const code = readCode(credentials?.code);
                if (code.length !== 8) throw new SignInError('access');
                await dbConnect();
                const member = await StaffMember.findOneAndUpdate(
                    { accessHash: keyedHash(code), accessExpiresAt: { $gt: new Date() }, isActive: true },
                    { $unset: { accessHash: 1, accessExpiresAt: 1 }, $set: { lastSeenAt: new Date() } },
                    { returnDocument: 'after' },
                );
                if (!member) throw new SignInError('access');
                return { id: member._id.toString(), name: member.name, role: 'staff', sessionVersion: member.sessionVersion };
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
            }
            return token;
        },
        session({ session, token }) {
            session.user = { ...session.user, id: token.sub, role: token.role, sessionVersion: token.sessionVersion };
            return session;
        },
    },
    secret: process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET,
});
