'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { signOut } from 'next-auth/react';
import { AnimatePresence, motion } from 'framer-motion';
import { Check as Tick, ScanLine, UtensilsCrossed } from 'lucide-react';
import { api } from '@/lib/client';
import { looksLikeCode, readCode } from '@/lib/code-text';
import { useChime } from '@/lib/use-chime';
import { isOpen, useOrders } from '@/lib/use-orders';
import { useWedge } from '@/lib/use-wedge';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import Check from './Check';
import OrderCard from './OrderCard';
import Scanner from './Scanner';
import styles from './Waiter.module.css';

/** The waiter's phone: scan a cart, choose the table, follow the orders. */
export default function Waiter({ name, tables, code: firstCode, manager }) {
    const [tab, setTab] = useState('scan');
    const [ticket, setTicket] = useState(null);
    const [opening, setOpening] = useState(false);
    const [message, setMessage] = useState(null);
    const [typed, setTyped] = useState('');
    const [done, setDone] = useState(null);
    const ignored = useRef({}); // code -> until when the camera ignores it
    const chime = useChime();
    const { orders, currency, error, refresh, setStatus } = useOrders({ onNew: chime });
    const waiting = (orders || []).filter(isOpen);
    const past = (orders || []).filter((o) => !isOpen(o));

    const open = useCallback(async (code, again) => {
        if (!again && ignored.current[code] > Date.now()) return; // still in front of the camera
        setOpening(true);
        setMessage(null);
        try {
            setTicket(await api(`/api/staff/tickets/${code}`));
            setTab('scan');
            setTyped('');
        } catch (e) {
            if (e.status === 401) return window.location.reload();
            ignored.current[code] = Date.now() + 5000;
            setTicket(null);
            setMessage(e.message);
        } finally {
            setOpening(false);
        }
    }, []);

    useWedge((code) => open(code, true));

    // The code was scanned with the phone's own camera app
    useEffect(() => {
        if (!firstCode) return;
        window.history.replaceState(null, '', '/serveur');
        // eslint-disable-next-line react-hooks/set-state-in-effect
        open(firstCode, true);
    }, [firstCode, open]);

    useEffect(() => {
        if (!done) return;
        const timer = setTimeout(() => setDone(null), 1900);
        return () => clearTimeout(timer);
    }, [done]);

    const type = (value) => {
        const code = readCode(value).slice(0, 5);
        setTyped(code);
        setMessage(null);
        if (looksLikeCode(code) && code.length === 4) open(code, true);
    };

    return (
        <main className={styles.waiter} data-tab={tab}>
            <header className={styles.top}>
                <Logo className={styles.logo} />
                <p>{name}</p>
            </header>

            {tab === 'scan' ? (
                <>
                    <Scanner onCode={open} paused={Boolean(ticket || opening || done)} />
                    <form className={styles.manual} onSubmit={(e) => { e.preventDefault(); if (typed) open(typed, true); }}>
                        {message && <p role="alert">{message}</p>}
                        <label>
                            <span className="sr-only">Code du client</span>
                            <input value={typed} onChange={(e) => type(e.target.value)} placeholder="ou tapez son code" autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} enterKeyHint="go" data-filled={typed ? true : undefined} />
                        </label>
                    </form>
                    <AnimatePresence>
                        {ticket && !done && (
                            <Check
                                key={`${ticket.code}-${ticket.version}`}
                                ticket={ticket}
                                tables={tables}
                                onBack={() => setTicket(null)}
                                onChanged={() => open(ticket.code, true)}
                                onDone={(order) => { ignored.current[order.code] = Date.now() + 30000; setTicket(null); setDone(order); navigator.vibrate?.([30, 50, 30]); refresh(); }}
                            />
                        )}
                    </AnimatePresence>
                </>
            ) : (
                <div className={styles.orders}>
                    <Title as="h1" size="l" first={waiting.length ? `${waiting.length} en cours` : 'Tout est'} second={waiting.length ? 'à servir' : 'servi'} />
                    {error && <p className={styles.error} role="alert">{error}</p>}
                    <div className={styles.list}>
                        {[...waiting].reverse().map((o) => <OrderCard key={o._id} order={o} currency={currency} onStatus={setStatus} />)}
                    </div>
                    {past.length > 0 && (
                        <details className={styles.past}>
                            <summary>Déjà servies ({past.length})</summary>
                            <div className={styles.list}>{past.map((o) => <OrderCard key={o._id} order={o} currency={currency} onStatus={setStatus} />)}</div>
                        </details>
                    )}
                    <p className={styles.leave}>
                        {manager ? <a href="/admin">Ouvrir l’espace responsable</a> : <button type="button" onClick={() => signOut({ redirectTo: '/serveur' })}>Déconnecter ce téléphone</button>}
                    </p>
                </div>
            )}

            <nav className={styles.tabs} aria-label="Espace serveur">
                <button type="button" aria-current={tab === 'scan' ? 'page' : undefined} onClick={() => setTab('scan')}><ScanLine size={22} aria-hidden="true" /> Scanner</button>
                <button type="button" aria-current={tab === 'orders' ? 'page' : undefined} onClick={() => { setTab('orders'); setTicket(null); refresh(); }}>
                    <UtensilsCrossed size={20} aria-hidden="true" /> Commandes{waiting.length > 0 && <b>{waiting.length}</b>}
                </button>
            </nav>

            <AnimatePresence>
                {done && (
                    <motion.button type="button" className={styles.done} onClick={() => setDone(null)} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }}>
                        <motion.span className={styles.tick} initial={{ scale: 0.3, rotate: -40 }} animate={{ scale: 1, rotate: 0 }} transition={{ type: 'spring', stiffness: 260, damping: 16 }}><Tick size={62} strokeWidth={2.6} /></motion.span>
                        <Title as="p" size="l" first={done.tableNumber ? `Table ${done.tableNumber}` : 'À emporter'} second="c’est envoyé" />
                    </motion.button>
                )}
            </AnimatePresence>
        </main>
    );
}
