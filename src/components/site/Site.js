'use client';
import { createContext, Suspense, useCallback, useContext, useEffect, useMemo, useRef } from 'react';
import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { cart } from '@/lib/cart';
import { usePreparedTicket } from '@/lib/use-ticket';
import ProductSheet from '@/components/menu/ProductSheet';
import Dock from './Dock';

const SiteContext = createContext(null);
export const useSite = () => useContext(SiteContext);

/** Reads what depends on the address: opened product, and table number from a table's QR code. */
function FromAddress({ dishes, onClose }) {
    const params = useSearchParams();
    const table = params.get('table');
    useEffect(() => {
        if (table) cart.setTable({ number: table.slice(0, 20), until: Date.now() + 4 * 3600e3 });
    }, [table]);
    const dish = dishes.find((d) => d._id === params.get('p')) || null;
    return <ProductSheet dish={dish} onClose={onClose} />;
}

export default function Site({ menu, children }) {
    const router = useRouter();
    const pathname = usePathname();
    const arrived = useRef(null);
    const openedHere = useRef(false);
    usePreparedTicket(pathname !== '/panier' && menu.cafe.acceptsOrders);

    useEffect(() => {
        arrived.current?.();
        arrived.current = null;
    }, [pathname]);

    /** Changes page through the opening of the O, when the browser can. */
    const go = useCallback((href) => {
        if (!document.startViewTransition) return router.push(href);
        document.startViewTransition(() => new Promise((resolve) => {
            arrived.current = resolve;
            setTimeout(resolve, 1500);
            router.push(href);
        }));
    }, [router]);

    const openDish = useCallback((id) => {
        const url = new URL(window.location.href);
        url.searchParams.set('p', id);
        openedHere.current = true;
        window.history.pushState(null, '', url);
    }, []);

    const closeDish = useCallback(() => {
        if (openedHere.current) {
            openedHere.current = false;
            window.history.back();
            return;
        }
        const url = new URL(window.location.href);
        url.searchParams.delete('p');
        window.history.replaceState(null, '', url);
    }, []);

    /** One tap: the product with its first size, a photo flying to the cart. */
    const quickAdd = useCallback((dish, from) => {
        cart.add({ dish, size: dish.sizes[0] || null });
        window.dispatchEvent(new CustomEvent('browse:added', { detail: { image: dish.image, rect: from?.getBoundingClientRect() } }));
    }, []);

    const value = useMemo(() => ({ menu, currency: menu.cafe?.currency || 'DH', go, openDish, quickAdd }), [menu, go, openDish, quickAdd]);

    return (
        <SiteContext.Provider value={value}>
            {children}
            <Dock />
            <Suspense fallback={null}>
                <FromAddress dishes={menu.dishes} onClose={closeDish} />
            </Suspense>
        </SiteContext.Provider>
    );
}
