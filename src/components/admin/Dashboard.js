'use client';
import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { api, whileVisible } from '@/lib/client';
import { money, plural } from '@/lib/format';
import Bars from './Bars';
import { Loading, Page } from './ui';
import styles from './Dashboard.module.css';

// The days are the café's: read as plain dates, whatever the clock of this computer says
const date = (key, options) => new Date(`${key.length === 7 ? `${key}-01` : key}T12:00:00Z`).toLocaleDateString('fr-FR', { ...options, timeZone: 'UTC' });
const monthName = (key) => date(key, { month: 'long', year: 'numeric' });
const shift = (key, by) => { const [y, m] = key.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + by, 1)).toISOString().slice(0, 7); };

const STATUS = [
    ['Reçues', ['pending', 'confirmed']],
    ['En préparation', ['preparing']],
    ['Prêtes', ['out-for-delivery']],
    ['Servies', ['delivered']],
    ['Annulées', ['cancelled']],
];
const inStatus = (status, keys) => keys.reduce((t, k) => t + (status[k] || 0), 0);

const Figure = ({ label, value, note }) => <div className={styles.figure}><dt>{label}</dt><dd>{value}</dd>{note && <dd className={styles.note}>{note}</dd>}</div>;

/** Names from the first to the last, by amount or by number, with a thin bar to compare them. */
function Ranking({ title, rows, by = 'total', currency, unit, empty }) {
    const top = Math.max(...rows.map((r) => r[by]), 1);
    const figures = (r) => (by === 'total' ? [money(r.total, currency), unit(r.count)] : [unit(r.count), money(r.total, currency)]);
    return (
        <section className={styles.block}>
            <h3>{title}</h3>
            {rows.length ? (
                <ol className={styles.ranking}>
                    {rows.map((r) => (
                        <li key={r.name}>
                            <p><strong>{r.name}</strong><span>{figures(r)[0]}</span></p>
                            <div aria-hidden="true"><i style={{ width: `${(r[by] / top) * 100}%` }} /></div>
                            <small>{figures(r)[1]}</small>
                        </li>
                    ))}
                </ol>
            ) : <p className={styles.none}>{empty}</p>}
        </section>
    );
}

const orders = (n) => plural(n, 'commande');
const pieces = (n) => plural(n, 'vendu');

export default function Dashboard() {
    const [month, setMonth] = useState(null); // null: the month in progress
    const [data, setData] = useState(null);
    const [error, setError] = useState(null);
    const [attempt, setAttempt] = useState(0);

    useEffect(() => {
        let closed = false;
        const load = async () => {
            try {
                const next = await api(`/api/admin/dashboard${month ? `?month=${month}` : ''}`);
                if (!closed) { setData(next); setError(null); }
            } catch (e) {
                if (e.status === 401) return window.location.reload(); // signed out: back to the sign-in screen
                if (!closed) setError(e.message);
            }
        };
        load();
        const stop = whileVisible(load, () => 30000);
        return () => { closed = true; stop(); };
    }, [month, attempt]);

    if (!data) return <Loading error={error} retry={() => setAttempt((n) => n + 1)} />;

    const { today, yesterday, month: m, months, currency, first } = data;
    const amount = (n) => money(n, currency);
    const waiting = inStatus(today.status, ['pending', 'confirmed', 'preparing', 'out-for-delivery']);
    const thisMonth = months.at(-1).key;
    const pick = (key) => setMonth(key === thisMonth ? null : key);
    const loading = (month || thisMonth) !== m.key;
    const change = m.before.total > 0 ? Math.round(((m.total - m.before.total) / m.before.total) * 100) : null;
    const active = m.days.filter((d) => d.count > 0);

    return (
        <Page first="Tableau" second="de bord">
            {error && <p className={styles.error} role="alert">{error}</p>}

            <section aria-labelledby="today" className={styles.part}>
                <div className={styles.hero}>
                    <h2 id="today">Aujourd’hui, {date(today.day, { weekday: 'long', day: 'numeric', month: 'long' })}</h2>
                    <p className={styles.amount}>{amount(today.total)}</p>
                    <p>Hier : {amount(yesterday.total)}, {orders(yesterday.count)}</p>
                </div>
                <dl className={styles.figures}>
                    <Figure label="Commandes" value={today.count} />
                    <Figure label="Panier moyen" value={amount(today.average)} />
                    <Figure label="À servir" value={waiting} />
                    <Figure label="Annulées" value={today.status.cancelled || 0} />
                </dl>
                {today.count > 0 && (
                    <div className={styles.pair}>
                        <Ranking title="Par serveur" rows={today.waiters} currency={currency} unit={orders} />
                        <Ranking title="Les plus demandés" by="count" rows={today.best.slice(0, 5)} currency={currency} unit={pieces} />
                    </div>
                )}
            </section>

            <section aria-labelledby="month" className={styles.part} aria-busy={loading} data-loading={loading || undefined}>
                <header className={styles.month}>
                    <button type="button" aria-label="Mois précédent" disabled={m.key <= first} onClick={() => pick(shift(m.key, -1))}><ChevronLeft size={24} /></button>
                    <h2 id="month" aria-live="polite">{monthName(m.key)}</h2>
                    <button type="button" aria-label="Mois suivant" disabled={m.current} onClick={() => pick(shift(m.key, 1))}><ChevronRight size={24} /></button>
                </header>
                <dl className={styles.figures}>
                    <Figure
                        label="Total du mois" value={amount(m.total)}
                        note={change === null ? null : `${change > 0 ? '+' : ''}${change} % par rapport à ${date(m.before.key, { month: 'long' })}${m.current ? ', à la même date' : ''}`}
                    />
                    <Figure label="Commandes" value={m.count} />
                    <Figure label="Panier moyen" value={amount(m.average)} />
                    <Figure label="Meilleur jour" value={active.length ? amount(Math.max(...active.map((d) => d.total))) : '–'} note={active.length ? date(active.reduce((a, b) => (b.total > a.total ? b : a)).day, { weekday: 'long', day: 'numeric' }) : null} />
                </dl>

                <section className={styles.block}>
                    <h3>Montant de chaque jour, en {currency}</h3>
                    <Bars
                        label={`Montant de chaque jour, ${monthName(m.key)}`} format={amount}
                        items={m.days.map((d, i) => ({ key: d.day, value: d.total, off: d.future, axis: i === 0 || (i + 1) % 5 === 0 ? i + 1 : '', title: date(d.day, { weekday: 'long', day: 'numeric', month: 'long' }), detail: orders(d.count) }))}
                    />
                    {active.length > 0 && (
                        <details className={styles.table}>
                            <summary>Voir les montants en liste</summary>
                            <table>
                                <thead><tr><th scope="col">Jour</th><th scope="col">Commandes</th><th scope="col">Montant</th></tr></thead>
                                <tbody>{[...active].reverse().map((d) => <tr key={d.day}><th scope="row">{date(d.day, { weekday: 'long', day: 'numeric' })}</th><td>{d.count}</td><td>{amount(d.total)}</td></tr>)}</tbody>
                            </table>
                        </details>
                    )}
                </section>

                <div className={styles.pair}>
                    <Ranking title="Les plus vendus" by="count" rows={m.best} currency={currency} unit={pieces} empty="Aucune vente ce mois-ci." />
                    <div className={styles.stack}>
                        <Ranking title="Par serveur" rows={m.waiters} currency={currency} unit={orders} empty="Aucune commande ce mois-ci." />
                        <section className={styles.block}>
                            <h3>Statut des commandes</h3>
                            <ul className={styles.status}>{STATUS.map(([label, keys]) => <li key={label}><span>{label}</span><b>{inStatus(m.status, keys)}</b></li>)}</ul>
                        </section>
                    </div>
                </div>
            </section>

            <section aria-labelledby="year" className={styles.part}>
                <h2 id="year">Mois par mois</h2>
                <div className={styles.block}>
                    <p className={styles.none}>Touchez un mois pour voir son détail.</p>
                    <Bars
                        label="Montant des 12 derniers mois" format={amount} selected={m.key} onPick={pick}
                        items={months.map((x) => ({ key: x.key, value: x.total, off: x.key < first, axis: date(x.key, { month: 'short' }).replace('.', ''), letter: date(x.key, { month: 'narrow' }), title: monthName(x.key), detail: orders(x.count) }))}
                    />
                </div>
            </section>
        </Page>
    );
}
