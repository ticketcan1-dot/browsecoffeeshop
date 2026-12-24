'use client';
import { useEffect, useRef } from 'react';
import { plural, twoVoices } from '@/lib/format';
import Title from '@/components/brand/Title';
import Photo from '@/components/Photo';
import NavLink from '@/components/site/NavLink';
import { useSite } from '@/components/site/Site';
import styles from './Collections.module.css';

/** The collections as tall cards that turn in space while they are swiped. */
export default function Collections() {
    const { menu } = useSite();
    const track = useRef(null);
    const cards = menu.collections
        .map((c) => ({ ...c, dishes: menu.dishes.filter((d) => d.collection === c._id) }))
        .filter((c) => c.dishes.length);

    useEffect(() => {
        const el = track.current;
        let frame = 0;
        const turn = () => {
            frame = 0;
            const middle = el.scrollLeft + el.clientWidth / 2;
            for (const card of el.children) {
                const x = (card.offsetLeft + card.offsetWidth / 2 - middle) / card.offsetWidth;
                card.style.setProperty('--x', Math.max(-1.6, Math.min(1.6, x)).toFixed(3));
            }
        };
        const ask = () => { frame ||= requestAnimationFrame(turn); };
        turn();
        el.addEventListener('scroll', ask, { passive: true });
        window.addEventListener('resize', ask);
        return () => {
            cancelAnimationFrame(frame);
            el.removeEventListener('scroll', ask);
            window.removeEventListener('resize', ask);
        };
    }, []);

    if (!cards.length) return null;
    return (
        <section className={styles.section}>
            <Title first="Envie" second="de quoi ?" className={styles.title} />
            <ul ref={track} className={styles.track} style={{ '--count': cards.length }}>
                {cards.map((c) => {
                    const [first, second] = twoVoices(c.name);
                    return (
                        <li key={c._id} className={styles.item}>
                            <NavLink href={`/carte#c-${c._id}`} className={styles.card}>
                                <span className={styles.photo}><Photo src={c.image || c.dishes[0].image} sizes="(min-width: 900px) 30vw, 78vw" className={styles.image} /></span>
                                <span className={styles.text}>
                                    <Title as="h3" size="m" first={first} second={second} />
                                    <span className={styles.count}>{plural(c.dishes.length, 'produit')}</span>
                                </span>
                            </NavLink>
                        </li>
                    );
                })}
            </ul>
        </section>
    );
}
