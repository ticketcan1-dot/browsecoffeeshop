'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cart, useCart } from '@/lib/cart';
import { api, whileVisible } from '@/lib/client';

const call = (method, path, body, secret) => api(path, { method, body, headers: secret && { 'X-Ticket-Secret': secret } });

const toItems = (lines) => lines.map((l) => ({ dish: l.dish, quantity: l.quantity, size: l.size?.name || null, supplements: l.supplements.map((s) => s._id) }));

/** Last answer received for each order, so that the validated ticket shows without any wait. */
const known = new Map();

/**
 * Keeps the customer's code up to date with the cart, and watches for the waiter's validation.
 * The code never changes while the cart is edited.
 */
export function useTicket() {
    const { lines, ticket, table } = useCart();
    const [view, setView] = useState(null);
    const [error, setError] = useState(null);
    const [busy, setBusy] = useState(false);
    const [retry, setRetry] = useState(0);
    const signature = JSON.stringify(toItems(lines));
    const sent = useRef(null);

    const accept = useCallback((data, secret) => {
        setError(null);
        if (data.status === 'ordered') {
            known.set(data.code, data);
            sent.current = null;
            setView(null);
            navigator.vibrate?.([40, 60, 40]);
            window.scrollTo({ top: 0 });
            cart.ordered({ code: data.code, secret });
            return;
        }
        setView(data);
        cart.sync(data.lines);
    }, []);

    // Send the cart: the first time at once, then shortly after each change
    useEffect(() => {
        const items = JSON.parse(signature);
        if (!items.length || sent.current === signature) return;
        let cancelled = false;
        const send = async () => {
            setBusy(true);
            try {
                let data, { ticket: current } = cart.get();
                if (current) {
                    try {
                        data = await call('PUT', `/api/tickets/${current.code}`, { items }, current.secret);
                    } catch (e) {
                        if (e.code === 'ordered') data = await call('GET', `/api/tickets/${current.code}`, null, current.secret);
                        else if (e.code === 'expired') current = null;
                        else throw e;
                    }
                }
                if (!current) {
                    const { table: t } = cart.get();
                    data = await call('POST', '/api/tickets', { items, tableNumber: t && t.until > Date.now() ? t.number : null });
                    current = { code: data.code, secret: data.secret };
                    cart.setTicket(current);
                }
                sent.current = signature;
                if (!cancelled) accept(data, current.secret);
            } catch (e) {
                if (!cancelled) setError(e.status === 0 ? 'Pas de connexion. Votre panier est gardé, le code arrive dès que le réseau revient.' : e.message);
            } finally {
                if (!cancelled) setBusy(false);
            }
        };
        const timer = setTimeout(send, sent.current ? 350 : 0);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [signature, retry, accept]);

    // Watch for the waiter's scan: often at first, less often when the phone stays on the table
    useEffect(() => {
        if (!ticket) return;
        const since = Date.now();
        return whileVisible(async () => {
            if (!sent.current) return;
            try {
                const data = await call('GET', `/api/tickets/${ticket.code}`, null, ticket.secret);
                if (cart.get().ticket?.code === ticket.code) accept(data, ticket.secret);
            } catch (e) {
                if (e.code === 'expired') {
                    sent.current = null;
                    cart.setTicket(null);
                    setRetry((n) => n + 1);
                }
            }
        }, () => (Date.now() - since < 4 * 60e3 ? 2500 : 8000));
    }, [ticket, accept]);

    // Try again by itself when the network comes back
    useEffect(() => {
        if (!error) return;
        const again = () => setRetry((n) => n + 1);
        const timer = setTimeout(again, 5000);
        window.addEventListener('online', again);
        return () => { clearTimeout(timer); window.removeEventListener('online', again); };
    }, [error, retry]);

    return { lines, view: lines.length ? view : null, error, busy, table };
}

/** Follows a validated order: received, being prepared, ready, served. */
export function useOrder({ code, secret }) {
    const [view, setView] = useState(() => known.get(code) || null);
    useEffect(() => {
        const check = async () => {
            try {
                const data = await call('GET', `/api/tickets/${code}`, null, secret);
                if (!data.order) return cart.forget(code);
                known.set(code, data);
                setView(data);
                cart.settle(code, ['delivered', 'cancelled'].includes(data.order.status));
            } catch (e) {
                if (e.code === 'expired') cart.forget(code);
            }
        };
        check();
        return whileVisible(check, () => (known.get(code)?.order?.status === 'delivered' ? 30000 : 6000));
    }, [code, secret]);
    return view;
}
