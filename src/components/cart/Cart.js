'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { Minus, Plus } from 'lucide-react';
import { cart, cartTotal, useCart } from '@/lib/cart';
import { money, plural } from '@/lib/format';
import { ORDER_STATUS } from '@/lib/site';
import { useOrder, useTicket } from '@/lib/use-ticket';
import Logo, { Leaf } from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import { Barcode, QrCode } from '@/components/code/Codes';
import Paper, { Tear } from '@/components/code/Paper';
import Photo from '@/components/Photo';
import NavLink from '@/components/site/NavLink';
import { useSite } from '@/components/site/Site';
import styles from './Cart.module.css';

const EASE = [0.22, 1, 0.36, 1];

/** Keeps the screen on while the code is shown to the waiter (five minutes at most, for the battery). */
function useAwake(on) {
    useEffect(() => {
        if (!on || !navigator.wakeLock) return;
        let lock, closed = false;
        const ask = async () => {
            if (document.hidden || closed) return;
            const granted = await navigator.wakeLock.request('screen').catch(() => null);
            if (closed) granted?.release().catch(() => {});
            else lock = granted;
        };
        const stop = () => { closed = true; lock?.release().catch(() => {}); };
        ask();
        const timer = setTimeout(stop, 5 * 60e3);
        document.addEventListener('visibilitychange', ask);
        return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', ask); stop(); };
    }, [on]);
}

function Options({ size, supplements }) {
    const parts = [size, ...supplements].filter(Boolean);
    return parts.length ? <p className={styles.options}>{parts.join(', ')}</p> : null;
}

const Thumb = ({ src }) => src ? <span className={styles.photo}><Photo src={src} sizes="60px" /></span> : null;

function Line({ line, image, currency }) {
    return (
        <motion.li layout="position" className={styles.line} data-off={line.unavailable || undefined} exit={{ opacity: 0, height: 0, transition: { duration: 0.25 } }}>
            <Thumb src={image} />
            <div className={styles.what}>
                <p className={styles.name}>{line.name}</p>
                {line.unavailable ? <p className={styles.options}>N’est plus disponible</p> : <Options size={line.size?.name} supplements={line.supplements.map((s) => s.name)} />}
            </div>
            <span className={styles.amount}>{line.unavailable ? '' : money(line.unit * line.quantity, currency)}</span>
            <div className={styles.stepper} role="group" aria-label={`Quantité de ${line.name}`}>
                {line.unavailable
                    ? <button type="button" className={styles.remove} onClick={() => cart.setQuantity(line.key, 0)}>Retirer</button>
                    : (
                        <>
                            <button type="button" aria-label={line.quantity === 1 ? `Retirer ${line.name}` : 'Un de moins'} onClick={() => cart.setQuantity(line.key, line.quantity - 1)}><Minus size={17} strokeWidth={2.4} /></button>
                            <output>{line.quantity}</output>
                            <button type="button" aria-label="Un de plus" onClick={() => cart.setQuantity(line.key, line.quantity + 1)}><Plus size={17} strokeWidth={2.4} /></button>
                        </>
                    )}
            </div>
        </motion.li>
    );
}

const STAGES = ['pending', 'preparing', 'out-for-delivery', 'delivered'];

/** An order the waiter has validated. `alone`: no new cart is being composed above it. */
function Followed({ entry, alone }) {
    const { menu } = useSite();
    const view = useOrder(entry);
    if (!view?.order) return <div className={styles.waiting}><Leaf /></div>;
    const { order, currency, code } = view;
    const status = order.status === 'confirmed' ? 'pending' : order.status;
    const stage = STAGES.indexOf(status);
    const words = {
        pending: ['C’est noté,', 'on s’en occupe'],
        preparing: ['Ça chauffe,', 'on prépare'],
        'out-for-delivery': ['C’est prêt,', order.tableNumber ? 'on vous l’apporte' : 'venez la chercher'],
        delivered: ['Bon', 'appétit'],
        cancelled: ['Commande', 'annulée'],
    }[status];
    return (
        <section className={styles.followed} aria-label={`Commande ${code}`}>
            <div className={styles.news} aria-live="polite">
                <motion.div key={status} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: EASE }}>
                    <Title as={alone ? 'h1' : 'h2'} size={alone ? 'xl' : 'l'} first={words[0]} second={words[1]} />
                </motion.div>
            </div>
            {stage >= 0 && (
                <ol className={styles.stages}>
                    {STAGES.map((s, i) => <li key={s} data-on={i <= stage || undefined} aria-current={i === stage ? 'step' : undefined}><Leaf />{ORDER_STATUS[s].label}</li>)}
                </ol>
            )}
            <Paper className={styles.ticket}>
                <motion.p className={styles.stamp} initial={{ scale: 2.4, opacity: 0, rotate: -24 }} animate={{ scale: 1, opacity: 1, rotate: -7 }} transition={{ delay: 0.25, duration: 0.4, ease: [0.5, 0, 0.3, 1] }}>
                    {order.tableNumber ? `Table ${order.tableNumber}` : 'À emporter'}
                </motion.p>
                <p className={styles.reference}>Commande {code}{order.servedBy && `, prise par ${order.servedBy}`}</p>
                <Tear />
                <ul className={styles.lines}>
                    {order.lines.map((l, i) => (
                        <li key={i} className={styles.line}>
                            <Thumb src={menu.dishes.find((d) => d.name === l.name)?.image} />
                            <div className={styles.what}><p className={styles.name}>{l.quantity > 1 && `${l.quantity} × `}{l.name}</p><Options size={l.size} supplements={l.supplements} /></div>
                            <span className={styles.amount}>{money(l.price, currency)}</span>
                        </li>
                    ))}
                </ul>
                <p className={styles.total}><span>Total</span><strong>{money(order.total, currency)}</strong></p>
            </Paper>
        </section>
    );
}

/** Asks before emptying the cart: a slip of the finger must not lose the order. */
function ConfirmEmpty({ count, onClose }) {
    const dialog = useRef(null);
    useEffect(() => {
        const el = dialog.current;
        el.showModal();
        document.documentElement.style.overflow = 'hidden';
        return () => {
            document.documentElement.style.overflow = '';
            el.close();
        };
    }, []);
    return (
        <dialog ref={dialog} className={styles.confirm} aria-labelledby="empty-title" aria-describedby="empty-text"
            onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === dialog.current) onClose(); }}>
            <div>
                <Title as="h2" size="m" first="Vider" second="le panier ?" id="empty-title" />
                <p id="empty-text">{count > 1 ? `Vos ${count} articles seront retirés.` : count ? 'Votre article sera retiré.' : 'Tout sera retiré.'}</p>
                <button type="button" className="btn" onClick={onClose}>Garder mon panier</button>
                <button type="button" className="btn btn--ligne btn--danger" onClick={() => { onClose(); cart.clear(); }}>Oui, vider</button>
            </div>
        </dialog>
    );
}

export default function Cart() {
    const { currency, menu } = useSite();
    const { orders } = useCart();
    const { lines, view, error, busy, table } = useTicket();
    const [mounted, setMounted] = useState(false);
    const [early] = useState(Boolean(view)); // the code was ready before the cart opened: no wait, no fade
    const [emptying, setEmptying] = useState(false);
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => setMounted(true), []);
    useAwake(Boolean(view?.link));

    if (!mounted) return <main className={styles.page} />;

    if (!lines.length && !orders.length) {
        return (
            <main className={styles.page} data-empty>
                <Logo className={styles.logo} />
                <Title as="h1" size="xl" first="Rien ici" second="pour l’instant" />
                <p>Ajoutez ce qui vous fait envie, votre code apparaîtra ici.</p>
                <NavLink href="/carte" className="btn btn--creme">Voir la carte</NavLink>
            </main>
        );
    }

    const count = lines.reduce((t, l) => t + (l.unavailable ? 0 : l.quantity), 0);
    return (
        <main className={styles.page}>
            {lines.length > 0 && (
                <>
                    <h1 className="sr-only">Votre panier et son code</h1>
                    <motion.div className={styles.printer} initial={{ clipPath: 'inset(0 -40px 100% -40px)', y: -70 }} animate={{ clipPath: 'inset(0 -40px -60px -40px)', y: 0 }} transition={{ duration: 0.55, ease: EASE }}>
                        <Paper className={styles.ticket}>
                            <div className={styles.top}>
                                <Logo className={styles.brand} title="" />
                                {table && <span>Table {table.number}</span>}
                            </div>

                            <div className={styles.code} data-busy={busy || undefined}>
                                {view?.link ? (
                                    <motion.div initial={early ? false : { opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.25, ease: EASE }}>
                                        <QrCode text={view.link} className={styles.qr} />
                                        <Barcode text={view.code} className={styles.bars} />
                                        <p className={styles.letters} aria-label={`Code ${[...view.code].join(' ')}`}>{view.code}</p>
                                    </motion.div>
                                ) : <div className={styles.waiting}><Leaf /></div>}
                            </div>
                            <p className={styles.hint} role="status">
                                {error || (menu.cafe.acceptsOrders ? 'Montrez ce code à votre serveur' : 'Les commandes sont fermées pour le moment.')}
                            </p>

                            <Tear />
                            <ul className={styles.lines}><AnimatePresence initial={false}>{lines.map((l) => <Line key={l.key} line={l} image={menu.dishes.find((d) => d._id === l.dish)?.image || l.image} currency={currency} />)}</AnimatePresence></ul>
                            <p className={styles.total}><span>{plural(count, 'article')}</span><strong>{money(cartTotal(lines), currency)}</strong></p>
                        </Paper>
                    </motion.div>
                    <div className={styles.actions}>
                        <NavLink href="/carte" className="btn btn--creme">Ajouter autre chose</NavLink>
                        <button type="button" className="btn btn--nu" onClick={() => setEmptying(true)}>Vider le panier</button>
                    </div>
                    {emptying && <ConfirmEmpty count={count} onClose={() => setEmptying(false)} />}
                </>
            )}
            {orders.map((entry, i) => <Followed key={entry.code} entry={entry} alone={!lines.length && i === 0} />)}
            {!lines.length && <NavLink href="/carte" className="btn btn--ligne">Commander autre chose</NavLink>}
        </main>
    );
}
