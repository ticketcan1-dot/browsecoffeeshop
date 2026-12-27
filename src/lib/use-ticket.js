'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { cart, useCart } from '@/lib/cart';
import { api, whileVisible } from '@/lib/client';

const call = (method, path, body, secret) => api(path, { method, body, headers: secret && { 'X-Ticket-Secret': secret } });

const toItems = (lines) => lines.map((l) => ({ dish: l.dish, quantity: l.quantity, size: l.size?.name || null, supplements: l.supplements.map((s) => s._id) }));

/** Last answer received for each order, so that the validated ticket shows without any wait. */
const known = new Map();

const HOURS = 3600e3;
/** The table read from a table's QR code or NFC tag, while the visit lasts. */
const tableOf = ({ table }) => (table?.until > Date.now() ? table.number : null);
const signatureOf = (state) => JSON.stringify([toItems(state.lines), tableOf(state)]);
/** The code can be shown at once: it is known, and still valid on the server (which keeps it 6 hours). */
const ready = (ticket) => Boolean(ticket?.link && ticket.until > Date.now());

let queue = Promise.resolve();

/**
 * Sends the cart to the server, which gives it a code or updates the one it has. One request at a time: the page of the
 * menu and the cart never create two codes. Resolves to the server's answer, or null when the code was already up to date.
 */
export function syncTicket() {
    const job = queue.then(send);
    queue = job.catch(() => {});
    return job;
}

async function send() {
    const state = cart.get();
    const signature = signatureOf(state);
    if (!state.lines.length || (ready(state.ticket) && state.ticket.sent === signature)) return null;
    const body = { items: toItems(state.lines), tableNumber: tableOf(state) };
    let data, current = state.ticket;
    if (current) {
        try {
            data = await call('PUT', `/api/tickets/${current.code}`, body, current.secret);
        } catch (e) {
            if (e.code === 'ordered') return call('GET', `/api/tickets/${current.code}`, null, current.secret);
            if (e.code !== 'expired') throw e;
            current = null;
        }
    }
    data ||= await call('POST', '/api/tickets', body);
    // Emptied, or validated, while the answer was on its way
    const now = cart.get();
    if (current ? now.ticket?.code !== current.code : !now.lines.length) return null;
    cart.setTicket({ code: data.code, secret: current?.secret || data.secret, link: data.link, sent: signature, at: Date.now(), until: Date.now() + 5.5 * HOURS });
    cart.sync(data.lines);
    return data;
}

/** While the customer is still choosing, the code is prepared: it is already there when the cart opens. */
export function usePreparedTicket(on) {
    const state = useCart();
    const signature = signatureOf(state);
    useEffect(() => {
        if (!on) return;
        const timer = setTimeout(() => syncTicket().catch(() => {}), 500); // the cart itself says what went wrong
        return () => clearTimeout(timer);
    }, [on, signature]);
}

/**
 * Keeps the customer's code up to date with the cart, and watches for the waiter's validation.
 * The code never changes while the cart is edited.
 */
export function useTicket() {
    const state = useCart();
    const { lines, ticket, table } = state;
    const [error, setError] = useState(null);
    const [retry, setRetry] = useState(0);
    const signature = signatureOf(state);
    const opened = useRef(false);

    const accept = useCallback((data) => {
        setError(null);
        if (data?.status !== 'ordered') return;
        known.set(data.code, data);
        const { secret } = cart.get().ticket;
        navigator.vibrate?.([40, 60, 40]);
        window.scrollTo({ top: 0 });
        cart.ordered({ code: data.code, secret });
    }, []);

    // Send the cart: the first time at once, then shortly after each change
    useEffect(() => {
        let cancelled = false;
        const timer = setTimeout(async () => {
            opened.current = true;
            try {
                const data = await syncTicket();
                if (!cancelled) accept(data);
            } catch (e) {
                if (!cancelled) setError(e.status === 0 ? 'Pas de connexion. Votre panier est gardé, le code arrive dès que le réseau revient.' : e.message);
            }
        }, opened.current ? 350 : 0);
        return () => { cancelled = true; clearTimeout(timer); };
    }, [signature, retry, accept]);

    // Watch for the waiter's scan: often at first, less often when the phone stays on the table
    const { code, secret } = ticket || {};
    useEffect(() => {
        if (!code) return;
        const since = Date.now();
        const check = async () => {
            const now = cart.get();
            if (now.ticket?.sent !== signatureOf(now)) return;
            try {
                const data = await call('GET', `/api/tickets/${code}`, null, secret);
                if (cart.get().ticket?.code !== code) return;
                accept(data);
                if (data.lines) cart.sync(data.lines);
            } catch (e) {
                if (e.code === 'expired' && cart.get().ticket?.code === code) {
                    cart.setTicket(null);
                    setRetry((n) => n + 1);
                }
            }
        };
        // A code prepared some time ago is shown at once, and checked at once
        if (!(Date.now() - cart.get().ticket?.at < 5000)) check();
        return whileVisible(check, () => (Date.now() - since < 4 * 60e3 ? 2500 : 8000));
    }, [code, secret, accept]);

    // Try again by itself when the network comes back
    useEffect(() => {
        if (!error) return;
        const again = () => setRetry((n) => n + 1);
        const timer = setTimeout(again, 5000);
        window.addEventListener('online', again);
        return () => { clearTimeout(timer); window.removeEventListener('online', again); };
    }, [error, retry]);

    return { lines, view: lines.length && ready(ticket) ? ticket : null, error, busy: ticket?.sent !== signature, table };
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
