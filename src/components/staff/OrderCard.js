'use client';
import { useState } from 'react';
import { money, since } from '@/lib/format';
import { useNow } from '@/lib/use-now';
import { ORDER_STATUS, TAKEAWAY } from '@/lib/site';
import { Leaf } from '@/components/brand/Logo';
import styles from './OrderCard.module.css';

const STEPS = ['pending', 'preparing', 'out-for-delivery', 'delivered'];

/** Orders may also come from the "restaurant" project's own menu, with a delivery address. */
export function placeOf(order) {
    if (order.tableNumber) return `Table ${order.tableNumber}`;
    const address = order.customerInfo?.address;
    return !address || address === TAKEAWAY ? 'À emporter' : 'Livraison';
}

export default function OrderCard({ order, currency, onStatus, sorted = false }) {
    const now = useNow();
    const [asking, setAsking] = useState(false);
    const { next, action, label } = ORDER_STATUS[order.status] || {};
    const step = STEPS.indexOf(order.status === 'confirmed' ? 'pending' : order.status);
    const place = placeOf(order);
    const { name, address, phone } = order.customerInfo || {};
    const late = next && now - new Date(order.createdAt).getTime() > 20 * 60e3;

    return (
        <article className={styles.card} data-status={order.status} aria-label={`${place}, ${label}`}>
            <header className={styles.head}>
                <h3>{place}</h3>
                <p className={styles.steps} aria-hidden="true">{step >= 0 && STEPS.map((s, i) => <Leaf key={s} data-on={i <= step || undefined} />)}</p>
                <p className={styles.meta}><span data-late={late || undefined}>{since(order.createdAt, now)}</span>{[order.code, order.servedBy, !sorted && label].filter(Boolean).map((t) => <span key={t}>{t}</span>)}</p>
                {(name || place === 'Livraison') && <p className={styles.who}>{[name, place === 'Livraison' && address, phone].filter(Boolean).join(', ')}</p>}
            </header>
            <ul className={styles.lines}>
                {order.items.map((item, i) => {
                    const options = [item.size?.name, ...(item.supplements || []).map((s) => s.name)].filter(Boolean).join(', ');
                    return <li key={i}><b>{item.quantity}</b><span>{item.name}{options && <small>{options}</small>}</span></li>;
                })}
            </ul>
            {order.note && <p className={styles.note}>{order.note}</p>}
            <footer className={styles.foot}>
                {asking ? (
                    <>
                        <p>Annuler cette commande ?</p>
                        <button type="button" className="btn btn--danger" onClick={() => { setAsking(false); onStatus(order._id, 'cancelled'); }}>Oui, annuler</button>
                        <button type="button" className="btn btn--nu" onClick={() => setAsking(false)}>Non</button>
                    </>
                ) : (
                    <>
                        <strong>{money(order.totalAmount, currency)}</strong>
                        {next && <button type="button" className={styles.cancel} onClick={() => setAsking(true)}>Annuler</button>}
                        {next && <button type="button" className="btn" onClick={() => onStatus(order._id, next)}>{action}</button>}
                    </>
                )}
            </footer>
        </article>
    );
}
