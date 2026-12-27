'use client';
import { useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { ShoppingBag } from 'lucide-react';
import { Leaf, LetterO } from '@/components/brand/Logo';
import { cartCount, cartTotal, useCart } from '@/lib/cart';
import { money, plural } from '@/lib/format';
import Photo from '@/components/Photo';
import NavLink from './NavLink';
import { useSite } from './Site';
import styles from './Dock.module.css';

/** Main navigation: under the thumb on a phone, at the top right on a computer. */
export default function Dock() {
    const pathname = usePathname();
    const { currency } = useSite();
    const { lines, orders } = useCart();
    const count = cartCount(lines);
    const following = !count && orders.some((o) => !o.done);
    const bag = useRef(null);
    const [flying, setFlying] = useState([]);
    const [last, setLast] = useState(null);
    // The photos of what was chosen, the latest one in front
    const chosen = [...new Set(lines.filter((l) => !l.unavailable && l.image).map((l) => l.image))].sort((a, b) => (a === last) - (b === last)).slice(-3);

    useEffect(() => {
        const added = (event) => {
            navigator.vibrate?.(12);
            const target = bag.current?.getBoundingClientRect();
            const { image, rect } = event.detail;
            setLast(image);
            bag.current?.animate?.([{ scale: 1 }, { scale: 1.09 }, { scale: 1 }], { duration: 420, delay: rect ? 420 : 0, easing: 'cubic-bezier(.34,1.4,.5,1)' });
            if (!rect || !target) return;
            const id = Math.random();
            setFlying((list) => [...list, { id, image, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, dx: target.left + target.width / 2 - rect.left - rect.width / 2, dy: target.top + target.height / 2 - rect.top - rect.height / 2 }]);
            setTimeout(() => setFlying((list) => list.filter((f) => f.id !== id)), 700);
        };
        window.addEventListener('browse:added', added);
        return () => window.removeEventListener('browse:added', added);
    }, []);

    return (
        <>
            <nav className={styles.dock} aria-label="Navigation principale">
                <NavLink href="/" className={styles.home} aria-label="Accueil" aria-current={pathname === '/' ? 'page' : undefined}><LetterO /></NavLink>
                <NavLink href="/carte" className={styles.item} aria-current={pathname === '/carte' ? 'page' : undefined}>La carte</NavLink>
                {pathname !== '/panier' && (
                    <NavLink href="/panier" ref={bag} className={`${styles.item} ${styles.bag}`} data-full={count > 0 || undefined}
                        aria-label={count ? `Panier : ${plural(count, 'article')}, ${money(cartTotal(lines), currency)}. Afficher mon code` : following ? 'Suivre ma commande' : 'Panier vide'}>
                        {following ? <><Leaf className={styles.pulse} /><span>Ma commande</span></> : (
                            <>
                                {count > 0 && chosen.length
                                    ? <span className={styles.photos} aria-hidden="true">{chosen.map((image) => <span key={image}><Photo src={image} sizes="34px" priority /></span>)}</span>
                                    : <ShoppingBag size={19} strokeWidth={2} aria-hidden="true" />}
                                {count > 0 ? <><span key={count} className={styles.count}>{count}</span><span className={styles.total}>{money(cartTotal(lines), currency)}</span></> : <span>Panier</span>}
                            </>
                        )}
                    </NavLink>
                )}
            </nav>
            {flying.map((f) => (
                <span key={f.id} className={styles.fly} aria-hidden="true" style={{ left: f.x, top: f.y, '--dx': `${f.dx}px`, '--dy': `${f.dy}px`, backgroundImage: `url("${f.image.startsWith('/') ? `/_next/image?url=${encodeURIComponent(f.image)}&w=390&q=75` : f.image}")` }} />
            ))}
        </>
    );
}
