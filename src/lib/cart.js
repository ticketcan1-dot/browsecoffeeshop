'use client';
import { useSyncExternalStore } from 'react';

const KEY = 'browse-cart';
const DAY = 24 * 3600e3;
// lines: the cart being composed; ticket: its code; orders: what the waiter has already validated
const EMPTY = { lines: [], ticket: null, table: null, orders: [] };
let state = EMPTY;
let loaded = false;
const listeners = new Set();

function load() {
    if (loaded || typeof window === 'undefined') return;
    loaded = true;
    const read = () => {
        try {
            state = { ...EMPTY, ...JSON.parse(localStorage.getItem(KEY) || '{}') };
            state.orders = state.orders.filter((o) => o.at > Date.now() - DAY);
            if (state.table?.until < Date.now()) state.table = null;
        } catch {
            state = EMPTY;
        }
    };
    read();
    window.addEventListener('storage', (event) => {
        if (event.key === KEY) {
            read();
            listeners.forEach((l) => l());
        }
    });
}

function set(patch) {
    load();
    state = { ...state, ...patch };
    try {
        localStorage.setItem(KEY, JSON.stringify(state));
    } catch { /* private browsing: the cart lives until the page is closed */ }
    listeners.forEach((l) => l());
}

export const lineKey = (dish, size, supplements) => [dish, size || '', [...supplements].sort().join('+')].join('|');

export const cart = {
    get: () => { load(); return state; },
    /** `supplements`: [{ _id, name, price }] ; `size`: { name, price } or null */
    add({ dish, size = null, supplements = [], quantity = 1 }) {
        const { lines } = cart.get();
        const key = lineKey(dish._id, size?.name, supplements.map((s) => s._id));
        const found = lines.find((l) => l.key === key);
        const unit = Math.round((dish.price + (size?.price || 0) + supplements.reduce((t, s) => t + s.price, 0)) * 100) / 100;
        set({
            lines: found
                ? lines.map((l) => (l === found ? { ...l, unit, quantity: Math.min(50, l.quantity + quantity) } : l))
                : [...lines, { key, dish: dish._id, name: dish.name, image: dish.image, size, supplements, unit, quantity }],
        });
    },
    setQuantity(key, quantity) {
        set({ lines: cart.get().lines.flatMap((l) => (l.key !== key ? [l] : quantity > 0 ? [{ ...l, quantity: Math.min(50, quantity) }] : [])) });
    },
    /** The server is the reference for names, prices and availability. */
    sync(priced) {
        const byKey = new Map(priced.map((l) => [l.key, l]));
        set({
            lines: cart.get().lines.map((l) => {
                const s = byKey.get(l.key);
                if (!s) return l;
                return s.unavailable ? { ...l, unavailable: true } : { ...l, unavailable: false, name: s.name, unit: s.unit, supplements: s.supplements, size: s.size };
            }),
        });
    },
    setTicket: (ticket) => set({ ticket }),
    setTable: (table) => set({ table }),
    clear: () => set({ lines: [], ticket: null }),
    /** The waiter has validated: the order is followed, and the next cart starts empty with a new code. */
    ordered({ code, secret }) {
        const others = cart.get().orders.filter((o) => o.code !== code);
        set({ lines: [], ticket: null, orders: [{ code, secret, at: Date.now(), done: false }, ...others].slice(0, 6) });
    },
    settle(code, done) {
        const { orders } = cart.get();
        if (orders.some((o) => o.code === code && o.done !== done)) set({ orders: orders.map((o) => (o.code === code ? { ...o, done } : o)) });
    },
    forget: (code) => set({ orders: cart.get().orders.filter((o) => o.code !== code) }),
};

const subscribe = (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
};

export const useCart = () => useSyncExternalStore(subscribe, cart.get, () => EMPTY);

export const cartCount = (lines) => lines.reduce((t, l) => t + (l.unavailable ? 0 : l.quantity), 0);
export const cartTotal = (lines) => Math.round(lines.reduce((t, l) => t + (l.unavailable ? 0 : l.unit * l.quantity), 0) * 100) / 100;
