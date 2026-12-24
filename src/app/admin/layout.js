// Always read for the person who is signed in: the build must never need the database
export const dynamic = 'force-dynamic';

export const metadata = {
    title: 'Espace responsable',
    robots: { index: false },
    manifest: '/apps/admin.webmanifest',
};

export default function AdminRoot({ children }) {
    return children;
}
