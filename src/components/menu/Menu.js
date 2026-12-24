'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Search, X } from 'lucide-react';
import { twoVoices } from '@/lib/format';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import { useSite } from '@/components/site/Site';
import ProductCard from './ProductCard';
import styles from './Menu.module.css';

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** No hole at the end of a collection: which cards take two columns so that every row of 4 is full. */
function isBroad(k, count) {
    const missing = (4 - (count % 4)) % 4;
    if (missing === 3) return k === 0 || (count > 1 && k >= count - 2);
    return (missing > 0 && k === 0) || (missing === 2 && k === count - 1);
}

export default function Menu() {
    const { menu } = useSite();
    const [active, setActive] = useState(null);
    const [query, setQuery] = useState('');
    const head = useRef(null);
    const tabs = useRef(null);

    const groups = useMemo(() => {
        const list = menu.collections.map((c) => ({ ...c, dishes: menu.dishes.filter((d) => d.collection === c._id) }));
        list.push({ _id: 'autres', name: 'Et aussi', description: '', dishes: menu.dishes.filter((d) => !d.collection) });
        return list.filter((g) => g.dishes.length);
    }, [menu]);

    const found = useMemo(() => {
        const words = plain(query).split(/\s+/).filter(Boolean);
        if (!words.length) return null;
        return menu.dishes.filter((d) => {
            const text = plain([d.name, d.description, ...d.tags, ...d.ingredients.map((i) => i.name)].join(' '));
            return words.every((w) => text.includes(w));
        });
    }, [query, menu]);

    // The results come right under the search, without the big title
    const searching = Boolean(found);
    useEffect(() => {
        if (searching) window.scrollTo({ top: head.current.offsetHeight, behavior: 'instant' });
    }, [searching]);

    // The tab of the collection being read
    useEffect(() => {
        if (found) return;
        const sections = groups.map((g) => document.getElementById(`c-${g._id}`)).filter(Boolean);
        const read = () => {
            const line = window.innerHeight * 0.34;
            const current = sections.findLast((s) => s.getBoundingClientRect().top <= line) || sections[0];
            setActive(current?.id.slice(2) || null);
        };
        read();
        window.addEventListener('scroll', read, { passive: true });
        return () => window.removeEventListener('scroll', read);
    }, [groups, found]);

    useEffect(() => {
        const tab = tabs.current?.querySelector('[aria-current]');
        if (tab) tabs.current.scrollTo({ left: tab.offsetLeft - (tabs.current.clientWidth - tab.offsetWidth) / 2, behavior: 'smooth' });
    }, [active]);

    return (
        <main className={styles.menu}>
            <header ref={head} className={styles.head}>
                <Logo className={styles.logo} />
                <Title as="h1" size="xl" first="La carte" second="toute la journée" />
            </header>

            <div className={styles.bar}>
                {groups.length > 1 && !found && (
                    <nav ref={tabs} className={styles.tabs} aria-label="Collections">
                        {groups.map((g) => <a key={g._id} href={`#c-${g._id}`} aria-current={active === g._id || undefined}>{g.name}</a>)}
                    </nav>
                )}
                {menu.dishes.length > 8 && (
                    <label className={styles.search} data-open={query ? true : undefined}>
                        <Search size={20} aria-hidden="true" />
                        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher" aria-label="Chercher un produit" enterKeyHint="search" />
                        {query && <button type="button" onClick={() => setQuery('')} aria-label="Effacer la recherche"><X size={18} /></button>}
                    </label>
                )}
            </div>

            {found ? (
                <section className={`${styles.group} ${styles.found}`} aria-live="polite">
                    <Title size="m" first={found.length ? 'Trouvé' : 'Rien'} second={found.length ? `pour « ${query.trim()} »` : `pour « ${query.trim()} ». Essayez un autre mot.`} />
                    <div className={styles.grid}>{found.map((d) => <ProductCard key={d._id} dish={d} />)}</div>
                </section>
            ) : groups.map((g, i) => {
                const [first, second] = twoVoices(g.name);
                return (
                    <section key={g._id} id={`c-${g._id}`} className={styles.group}>
                        <Title size="l" first={first} second={second} />
                        {g.description && <p className={styles.about}>{g.description}</p>}
                        <div className={styles.grid}>
                            {g.dishes.map((d, k) => <ProductCard key={d._id} dish={d} wide={k === 0 && g.dishes.length % 2 === 1} broad={isBroad(k, g.dishes.length)} priority={i === 0 && k < 2} />)}
                        </div>
                    </section>
                );
            })}
            {!menu.dishes.length && <p className={styles.empty}>La carte arrive très bientôt.</p>}
        </main>
    );
}
