import { redirect } from 'next/navigation';
import { canSignIn } from '@/lib/db';

export const dynamic = 'force-dynamic';

export const metadata = {
    title: 'Espace serveur',
    robots: { index: false },
    manifest: '/apps/serveur.webmanifest',
};

export const viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: '#3a010d' };

export default function StaffLayout({ children }) {
    if (!canSignIn()) redirect('/admin/login'); // explains what is missing
    return children;
}
