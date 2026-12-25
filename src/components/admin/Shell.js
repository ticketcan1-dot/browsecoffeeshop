'use client';
import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { signOut } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Armchair, ChartColumn, CupSoda, LayoutGrid, LogOut, ReceiptText, ScanLine, SlidersHorizontal } from 'lucide-react';
import { api } from '@/lib/client';
import Logo from '@/components/brand/Logo';
import Who from '@/components/staff/Who';
import styles from './Shell.module.css';

const AdminContext = createContext(null);
export const useAdmin = () => useContext(AdminContext);

const LINKS = [
    ['/admin/tableau-de-bord', 'Tableau de bord', ChartColumn, 'Bilan'],
    ['/admin', 'Commandes', ReceiptText],
    ['/admin/produits', 'Produits', CupSoda],
    ['/admin/collections', 'Collections', LayoutGrid],
    ['/admin/salle', 'Salle', Armchair],
    ['/admin/reglages', 'Réglages', SlidersHorizontal],
];

export default function Shell({ name, cafe, currency, access, children }) {
    const pathname = usePathname();
    const [notice, setNotice] = useState(null);
    const timer = useRef(null);

    const notify = useCallback((text, kind = 'ok') => {
        clearTimeout(timer.current);
        setNotice({ text, kind, id: Math.random() });
        timer.current = setTimeout(() => setNotice(null), kind === 'error' ? 6000 : 2800);
    }, []);

    /** Sends a change to the API; shows what happened. Returns the saved data, or null. */
    const save = useCallback(async (path, options, message) => {
        try {
            const data = await api(path, options);
            if (message) notify(message);
            return data;
        } catch (error) {
            if (error.status === 401) window.location.href = '/admin/login';
            notify(error.message, 'error');
            return null;
        }
    }, [notify]);

    const value = useMemo(() => ({ notify, save, currency, canEdit: access.canEdit }), [notify, save, currency, access.canEdit]);

    return (
        <AdminContext.Provider value={value}>
            <div className={styles.shell}>
                <aside className={styles.side}>
                    <Link href="/" className={styles.logo} aria-label="Voir le site"><Logo /></Link>
                    <div className={styles.phone}>
                        <Who name={name} leaveTo="/admin/login" />
                        <Link href="/admin/reglages" aria-label="Réglages" aria-current={pathname === '/admin/reglages' ? 'page' : undefined}><SlidersHorizontal size={21} /></Link>
                    </div>
                    <nav className={styles.nav} aria-label="Espace responsable">
                        {LINKS.map(([href, label, Icon, short]) => (
                            <Link key={href} href={href} aria-current={pathname === href ? 'page' : undefined}><Icon size={21} strokeWidth={1.9} aria-hidden="true" /><span>{short ? <><span className={styles.long}>{label}</span><span className={styles.short}>{short}</span></> : label}</span></Link>
                        ))}
                    </nav>
                    <div className={styles.account}>
                        <p><strong>{name}</strong>{cafe}</p>
                        <a href="/serveur?gerant=1"><ScanLine size={19} aria-hidden="true" /> Scanner un panier</a>
                        <button type="button" onClick={() => signOut({ redirectTo: '/admin/login' })}><LogOut size={19} aria-hidden="true" /> Se déconnecter</button>
                                            </div>
                </aside>
                <main className={styles.main}>
                    {!access.canEdit && (
                        <p className={styles.banner}>{access.live ? 'Votre compte est en lecture seule.' : 'L’abonnement a expiré : la carte n’est plus visible par vos clients et ne peut plus être modifiée.'}</p>
                    )}
                    {children}
                </main>
                <div className={styles.notice} aria-live="polite">
                    <AnimatePresence>
                        {notice && (
                            <motion.p key={notice.id} data-kind={notice.kind} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 10 }} transition={{ duration: 0.25 }}>{notice.text}</motion.p>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </AdminContext.Provider>
    );
}
