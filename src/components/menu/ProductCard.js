'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Plus } from 'lucide-react';
import { money } from '@/lib/format';
import Photo from '@/components/Photo';
import { useSite } from '@/components/site/Site';
import styles from './ProductCard.module.css';

/** `wide`: takes the whole row on a phone. `broad`: takes two columns on a wide screen. */
export default function ProductCard({ dish, wide = false, broad = false, priority = false }) {
    const { currency, openDish, quickAdd } = useSite();
    const [added, setAdded] = useState(0);
    const photo = useRef(null);

    useEffect(() => {
        if (!added) return;
        const timer = setTimeout(() => setAdded(0), 1300);
        return () => clearTimeout(timer);
    }, [added]);

    return (
        <article className={styles.card} data-wide={wide || undefined} data-broad={broad || undefined}>
            <button type="button" className={styles.open} onClick={() => openDish(dish._id)} aria-label={`${dish.name}, ${money(dish.price, currency)}. Voir le détail`}>
                <span ref={photo} className={styles.photo}>
                    <Photo src={dish.image} priority={priority} sizes={`(min-width: 900px) ${broad ? 46 : 23}vw, ${wide ? 92 : 46}vw`} className={styles.image} />
                    {dish.tags.includes('Nouveau') && <span className={styles.tag}>Nouveau</span>}
                </span>
                <span className={styles.name}>{dish.name}</span>
                <span className={styles.price}>{dish.sizes.some((s) => s.price > 0) ? 'dès ' : ''}{money(dish.price, currency)}</span>
            </button>
            <button type="button" className={styles.add} data-added={added || undefined} aria-label={`Ajouter ${dish.name} au panier`}
                onClick={() => { quickAdd(dish, photo.current); setAdded((n) => n + 1); }}>
                {added ? <Check size={22} strokeWidth={2.6} aria-hidden="true" /> : <Plus size={22} strokeWidth={2.4} aria-hidden="true" />}
            </button>
        </article>
    );
}
