'use client';
import { useCallback, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { ScanBarcode } from 'lucide-react';
import { api } from '@/lib/client';
import { looksLikeCode, readCode } from '@/lib/code-text';
import { money, plural } from '@/lib/format';
import { useChime } from '@/lib/use-chime';
import { useNow } from '@/lib/use-now';
import { isOpen, useOrders } from '@/lib/use-orders';
import { useWedge } from '@/lib/use-wedge';
import Check from '@/components/staff/Check';
import OrderCard from '@/components/staff/OrderCard';
import { useAdmin } from './Shell';
import { Loading, Page } from './ui';
import styles from './Orders.module.css';

const COLUMNS = [
    ['Reçues', (o) => o.status === 'pending' || o.status === 'confirmed'],
    ['En préparation', (o) => o.status === 'preparing'],
    ['Prêtes', (o) => o.status === 'out-for-delivery'],
];

/** A day of work goes from 5 in the morning to 5 the next morning. */
function dayStart(now) {
    const day = new Date(now - 5 * 3600e3);
    return new Date(day.getFullYear(), day.getMonth(), day.getDate(), 5).getTime();
}

export default function Orders({ tables }) {
    const { notify } = useAdmin();
    const chime = useChime();
    const now = useNow();
    const { orders, currency, error, refresh, setStatus } = useOrders({ onNew: chime });
    const [column, setColumn] = useState(null); // phones show one status at a time
    const [typed, setTyped] = useState('');
    const [ticket, setTicket] = useState(null);

    const open = useCallback(async (code) => {
        try {
            setTicket(await api(`/api/staff/tickets/${code}`));
            setTyped('');
        } catch (e) {
            setTicket(null);
            notify(e.message, 'error');
        }
    }, [notify]);
    useWedge(open);

    if (!orders) return <Loading error={error} retry={refresh} />;

    const today = orders.filter((o) => new Date(o.createdAt).getTime() >= dayStart(now));
    const kept = today.filter((o) => o.status !== 'cancelled');
    const total = kept.reduce((t, o) => t + o.totalAmount, 0);
    const waiting = orders.filter(isOpen).reverse();
    const past = today.filter((o) => !isOpen(o));
    const shown = column ?? Math.max(0, COLUMNS.findIndex(([, is]) => waiting.some(is)));

    const sold = {};
    kept.forEach((o) => o.items.forEach((i) => { sold[i.name] = (sold[i.name] || 0) + i.quantity; }));
    const best = Object.entries(sold).sort((a, b) => b[1] - a[1]).slice(0, 5);

    return (
        <Page
            first={kept.length ? money(total, currency) : 'Prêts ?'}
            second={kept.length ? `${plural(kept.length, 'commande')} aujourd’hui` : 'La première commande arrive ici'}
            actions={(
                <form className={styles.code} onSubmit={(e) => { e.preventDefault(); if (typed) open(typed); }}>
                    <ScanBarcode size={22} aria-hidden="true" />
                    <input value={typed} onChange={(e) => { const c = readCode(e.target.value).slice(0, 5); setTyped(c); if (c.length === 4 && looksLikeCode(c)) open(c); }} placeholder="Code du client" aria-label="Code du client" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
                </form>
            )}
        >
            {error && <p className={styles.error} role="alert">{error}</p>}
            <div className={styles.pick} role="tablist" aria-label="Statut">
                {COLUMNS.map(([label, is], i) => <button key={label} type="button" role="tab" aria-selected={shown === i} onClick={() => setColumn(i)}>{label} <b>{waiting.filter(is).length}</b></button>)}
            </div>
            <div className={styles.board}>
                {COLUMNS.map(([label, is], i) => {
                    const list = waiting.filter(is);
                    return (
                        <section key={label} data-shown={shown === i || undefined} aria-label={label}>
                            <h2>{label} <b>{list.length}</b></h2>
                            {list.map((o) => <OrderCard key={o._id} order={o} currency={currency} onStatus={setStatus} sorted />)}
                            {!list.length && <p className={styles.none}>Rien pour l’instant.</p>}
                        </section>
                    );
                })}
            </div>

            {kept.length > 0 && (
                <div className={styles.day}>
                    <section>
                        <h2>Les plus demandés aujourd’hui</h2>
                        <ol className={styles.best}>{best.map(([name, count]) => <li key={name}><b>{count}</b>{name}</li>)}</ol>
                    </section>
                    <section>
                        <h2>Panier moyen</h2>
                        <p className={styles.average}>{money(total / kept.length, currency)}</p>
                    </section>
                </div>
            )}
            {past.length > 0 && (
                <details className={styles.past}>
                    <summary>Commandes terminées aujourd’hui ({past.length})</summary>
                    <div>{past.map((o) => <OrderCard key={o._id} order={o} currency={currency} onStatus={setStatus} />)}</div>
                </details>
            )}

            <AnimatePresence>
                {ticket && (
                    <div className={styles.over}>
                        <Check key={`${ticket.code}-${ticket.version}`} ticket={ticket} tables={tables} onBack={() => setTicket(null)} onChanged={() => open(ticket.code)}
                            onDone={(order) => { setTicket(null); notify(order.tableNumber ? `Table ${order.tableNumber} : commande envoyée` : 'À emporter : commande envoyée'); refresh(); }} />
                    </div>
                )}
            </AnimatePresence>
        </Page>
    );
}
