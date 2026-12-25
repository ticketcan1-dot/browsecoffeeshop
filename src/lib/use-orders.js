'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { api, whileVisible } from '@/lib/client';

export const isOpen = (order) => !['delivered', 'cancelled'].includes(order.status);

/** The orders of the service, refreshed on their own. `onNew` is called when one arrives. */
export function useOrders({ onNew } = {}) {
    const [data, setData] = useState({ orders: null, currency: 'DH' });
    const [error, setError] = useState(null);
    const seen = useRef(null);
    const pending = useRef(0);
    const notify = useRef(onNew);
    useEffect(() => { notify.current = onNew; });

    const refresh = useCallback(async () => {
        try {
            const next = await api('/api/staff/orders');
            if (pending.current) return; // a change is being saved: the next refresh will tell
            const fresh = seen.current ? next.orders.filter((o) => !seen.current.has(o._id)) : [];
            seen.current = new Set(next.orders.map((o) => o._id));
            setData(next);
            setError(null);
            if (fresh.length) notify.current?.(fresh);
        } catch (e) {
            if (e.status === 401) return window.location.reload(); // signed out: back to the sign-in screen
            setError(e.message);
        }
    }, []);

    useEffect(() => {
        // eslint-disable-next-line react-hooks/set-state-in-effect
        refresh();
        return whileVisible(refresh, () => 7000);
    }, [refresh]);

    const setStatus = useCallback(async (id, status) => {
        const change = (value) => setData((d) => ({ ...d, orders: d.orders.map((o) => (o._id === id ? { ...o, status: value(o) } : o)) }));
        let before;
        change((o) => { before = o.status; return status; });
        pending.current++;
        try {
            await api(`/api/staff/orders/${id}`, { method: 'PATCH', body: { status } });
            setError(null);
        } catch (e) {
            change(() => before);
            setError(e.message);
        } finally {
            pending.current--;
        }
    }, []);

    return { ...data, error, refresh, setStatus };
}
