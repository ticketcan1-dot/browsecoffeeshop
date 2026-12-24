'use client';
import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { api } from '@/lib/client';
import { money, plural } from '@/lib/format';
import styles from './Check.module.css';

const AWAY = '__a-emporter';

/** The cart that was just scanned: read it with the customer, choose the table, validate. */
export default function Check({ ticket, tables, onBack, onChanged, onDone }) {
    const [place, setPlace] = useState(() => (tables.includes(ticket.tableNumber) ? ticket.tableNumber : tables.length ? null : AWAY));
    const [name, setName] = useState('');
    const [note, setNote] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const picker = useRef(null);
    const heading = useRef(null);
    useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);

    const lines = ticket.lines.filter((l) => !l.unavailable);
    const missing = ticket.lines.filter((l) => l.unavailable);
    const count = lines.reduce((t, l) => t + l.quantity, 0);

    const validate = async () => {
        if (!place) return picker.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
        setBusy(true);
        setError(null);
        try {
            const away = place === AWAY;
            const order = await api(`/api/staff/tickets/${ticket.code}`, { method: 'POST', body: { version: ticket.version, ...(away ? { takeaway: true } : { tableNumber: place }), customerName: name, note } });
            onDone(order);
        } catch (e) {
            setBusy(false);
            setError(e.message);
            if (e.code === 'changed') onChanged();
        }
    };

    return (
        <motion.section className={styles.check} aria-labelledby="check-title" initial={{ y: '100%' }} animate={{ y: 0 }} exit={{ y: '104%' }} transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}>
            <header className={styles.head}>
                <button type="button" onClick={onBack} aria-label="Revenir au scanner"><ArrowLeft size={24} /></button>
                <h2 id="check-title" ref={heading} tabIndex={-1}>{ticket.code}</h2>
                <p>{plural(count, 'article')}</p>
            </header>

            <div className={styles.scroll}>
                <ul className={styles.lines}>
                    {lines.map((l) => (
                        <li key={l.key}>
                            <b>{l.quantity}</b>
                            <span>{l.name}<small>{[l.size?.name, ...l.supplements.map((s) => s.name)].filter(Boolean).join(', ')}</small></span>
                            <em>{money(l.price, ticket.currency)}</em>
                        </li>
                    ))}
                </ul>
                {missing.length > 0 && <p className={styles.missing}>Retiré, plus disponible : {missing.map((l) => l.name || 'un produit').join(', ')}.</p>}
                <p className={styles.total}><span>Total</span><strong>{money(ticket.total, ticket.currency)}</strong></p>

                <fieldset ref={picker} className={styles.places}>
                    <legend>Où va la commande ?</legend>
                    <div className={styles.grid}>
                        {tables.map((t) => <label key={t}><input type="radio" name="place" checked={place === t} onChange={() => setPlace(t)} /><span>{t}</span></label>)}
                        <label className={styles.away}><input type="radio" name="place" checked={place === AWAY} onChange={() => setPlace(AWAY)} /><span>À emporter</span></label>
                    </div>
                </fieldset>

                {place === AWAY && <label className={styles.field}><span>Prénom du client</span><input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} autoComplete="off" /></label>}
                <label className={styles.field}><span>Note pour la préparation</span><input value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} autoComplete="off" placeholder="Sans sucre, tout en même temps…" /></label>
            </div>

            <footer className={styles.foot}>
                {error && <p role="alert">{error}</p>}
                <button type="button" className="btn" disabled={busy || !lines.length} onClick={validate}>
                    {busy ? 'Envoi…' : !place ? 'Choisir la table' : place === AWAY ? 'Valider, à emporter' : `Valider, table ${place}`}
                </button>
            </footer>
        </motion.section>
    );
}
