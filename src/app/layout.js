import localFont from 'next/font/local';
import { SITE_ORIGIN } from '@/lib/site';
import './globals.css';

const display = localFont({ src: '../fonts/fraunces-display.woff2', weight: '700', variable: '--font-display', display: 'swap' });
const voice = localFont({ src: '../fonts/sofia-condensed-italic.woff2', weight: '300 500', style: 'italic', variable: '--font-voice', display: 'swap' });
const text = localFont({ src: '../fonts/sofia-sans.woff2', weight: '400 700', variable: '--font-text', display: 'swap' });

export const metadata = {
    metadataBase: SITE_ORIGIN ? new URL(SITE_ORIGIN) : undefined,
    title: { default: 'BROWSE · Coffee, Brunch All-Day & Sweets', template: '%s · BROWSE' },
    description: 'Matcha, café, brunch toute la journée et desserts. Composez votre commande sur votre téléphone, montrez votre code, c’est commandé.',
    manifest: '/apps/client.webmanifest',
    openGraph: { siteName: 'BROWSE', locale: 'fr_FR', type: 'website' },
};

export const viewport = {
    width: 'device-width',
    initialScale: 1,
    viewportFit: 'cover',
    themeColor: '#5c0315',
};

export default function RootLayout({ children }) {
    return (
        <html lang="fr" className={`${display.variable} ${voice.variable} ${text.variable}`}>
            <body>{children}</body>
        </html>
    );
}
