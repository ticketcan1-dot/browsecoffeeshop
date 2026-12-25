'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { filmFile, GLASS, SCENES } from '@/content/film';
import { money, twoVoices } from '@/lib/format';
import Logo, { Leaf } from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import NavLink from '@/components/site/NavLink';
import { useSite } from '@/components/site/Site';
import { LENGTH, frameAt, openAt, progressAt, sceneAt } from './timeline';
import styles from './Hero.module.css';

/** Each scene shows a product (chosen in the admin, or found by its name) and, as its title, the category of this product. */
function useScenes(menu) {
    return useMemo(() => SCENES.map((scene, i) => {
        const chosen = menu.cafe?.filmDishes?.[scene.key];
        const dish = menu.dishes.find((d) => d._id === chosen) || menu.dishes.find((d) => d.name.toLowerCase() === scene.dish.toLowerCase()) || null;
        const category = menu.collections.find((c) => c._id === dish?.collection) || (!dish && menu.collections[i]) || null;
        const name = category?.name || dish?.name || scene.label;
        const [first, second] = twoVoices(name);
        return { ...scene, dish, category, name, first, second, count: category ? menu.dishes.filter((d) => d.collection === category._id).length : 0 };
    }), [menu]);
}

export default function Hero() {
    const { menu, currency, quickAdd, openDish } = useSite();
    const scenes = useScenes(menu);
    const root = useRef(null);
    const stage = useRef(null);
    const glass = useRef(null);
    const canvas = useRef(null);
    const captions = useRef(null);
    const [ready, setReady] = useState(false);
    const [mode, setMode] = useState('film'); // film | simple (no WebGL) | still (no film on this device)
    const [active, setActive] = useState(SCENES[0].key);

    useEffect(() => {
        let player, closed = false;
        const cleanups = [];
        const fail = () => {
            if (closed) return;
            setReady(false);
            setMode(mode === 'film' ? 'simple' : 'still');
        };

        (async () => {
            // The film follows the finger, it never moves alone: it also plays when the iPhone has « Réduire les animations »
            if (mode === 'still') return;
            if (!window.createImageBitmap) return setMode('still');
            const { default: Player } = await import('./player');
            if (closed) return;
            const network = navigator.connection;
            try {
                player = new Player(canvas.current, {
                    poster: glass.current,
                    captions: captions.current,
                    simple: mode === 'simple',
                    onFail: fail,
                    onReady: () => setReady(true),
                    coarse: Boolean(network?.saveData || /2g/.test(network?.effectiveType || '')),
                });
            } catch {
                return fail();
            }

            const onScroll = () => {
                const box = root.current.getBoundingClientRect();
                const progress = Math.min(1, Math.max(0, -box.top / (box.height - stage.current.offsetHeight)));
                player.setProgress(progress);
                const set = (name, value) => stage.current.style.setProperty(name, value.toFixed(3));
                set('--away', Math.min(1, (progress * LENGTH) / 30));
                set('--open', openAt(frameAt(progress)));
                set('--end', Math.max(0, 1 - ((1 - progress) * LENGTH) / 30));
                setActive(sceneAt(progress));
            };
            onScroll();
            const visible = new IntersectionObserver(([entry]) => (entry.isIntersecting && !document.hidden ? player.start() : player.stop()));
            visible.observe(root.current);
            const size = new ResizeObserver(() => { player.resize(); onScroll(); });
            for (const el of [canvas.current, glass.current, captions.current]) if (el) size.observe(el);
            const onVisibility = () => {
                const box = root.current.getBoundingClientRect();
                if (document.hidden) player.stop();
                else if (box.bottom > 0 && box.top < window.innerHeight) player.start();
            };
            const onPointer = (e) => { if (e.pointerType === 'mouse') player.setTilt((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); };
            window.addEventListener('scroll', onScroll, { passive: true });
            window.addEventListener('pointermove', onPointer, { passive: true });
            document.addEventListener('visibilitychange', onVisibility);
            cleanups.push(() => {
                visible.disconnect();
                size.disconnect();
                window.removeEventListener('scroll', onScroll);
                window.removeEventListener('pointermove', onPointer);
                document.removeEventListener('visibilitychange', onVisibility);
            });
        })();

        return () => {
            closed = true;
            cleanups.forEach((c) => c());
            player?.dispose();
        };
    }, [mode]);

    const jump = (scene, i) => {
        const box = root.current, middle = i ? progressAt((scene.hold[0] + scene.hold[1]) / 2) : 0;
        window.scrollTo({ top: box.offsetTop + middle * (box.offsetHeight - stage.current.offsetHeight), behavior: 'smooth' });
    };

    return (
        <section ref={root} className={styles.hero} data-mode={mode} style={{ '--length': LENGTH }} aria-label="BROWSE">
            <div ref={stage} className={styles.stage} data-ready={ready || undefined} data-scene={active || undefined}>
                {/* The glass is in the page from the first second; the film starts exactly on it */}
                {GLASS.length > 0 && (
                    <div className={styles.table}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img ref={glass} className={styles.glass} src={filmFile('glass.webp')} width="1024" height="1024" alt="Verre de matcha glacé vu du dessus" fetchPriority="high" />
                    </div>
                )}
                <canvas key={mode} ref={canvas} className={styles.canvas} aria-hidden="true" />
                <div className={styles.shade} aria-hidden="true" />
                <div className={styles.veil} aria-hidden="true" />

                <h1 className={styles.brand}>
                    <Logo className={styles.logo} />
                    <span className={styles.motto}>Coffee, brunch all-day & sweets</span>
                </h1>

                <ol ref={captions} className={styles.scenes}>
                    {scenes.map((scene) => {
                        const on = active === scene.key;
                        return (
                            <li key={scene.key} className={styles.scene} data-on={on || undefined}>
                                <Title as="h2" size="l" first={scene.first} second={scene.second} />
                                {scene.dish && (
                                    <button type="button" className={styles.dish} tabIndex={on ? 0 : -1} onClick={() => openDish(scene.dish._id)}>
                                        {scene.dish.name}, <strong>{money(scene.dish.price, currency)}</strong>
                                    </button>
                                )}
                                <div className={styles.buy}>
                                    <NavLink href={scene.category ? `/carte#c-${scene.category._id}` : '/carte'} className="btn btn--creme" tabIndex={on ? 0 : -1}>
                                        {scene.count > 1 ? `Voir les ${scene.count} produits` : 'Voir la carte'}
                                    </NavLink>
                                    {scene.dish && (
                                        <button type="button" className="btn btn--ligne" tabIndex={on ? 0 : -1} aria-label={`Ajouter ${scene.dish.name} au panier`} onClick={(e) => quickAdd(scene.dish, e.currentTarget)}>
                                            <Plus size={20} aria-hidden="true" /> Ajouter
                                        </button>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ol>

                <nav className={styles.steps} aria-label="Catégories">
                    {scenes.map((scene, i) => (
                        <button key={scene.key} type="button" aria-current={active === scene.key || undefined} onClick={() => jump(scene, i)}><Leaf /><span>{scene.name}</span></button>
                    ))}
                </nav>
            </div>
        </section>
    );
}
