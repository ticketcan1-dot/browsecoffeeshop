'use client';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { filmImage, SCENES } from '@/content/film';
import { money, twoVoices } from '@/lib/format';
import Logo, { Leaf } from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import NavLink from '@/components/site/NavLink';
import { useSite } from '@/components/site/Site';
import { LENGTH, progressAt, sceneAt } from './timeline';
import styles from './Hero.module.css';

/** The product linked to each scene: chosen in the admin, or found by its name. */
function useScenes(menu) {
    return useMemo(() => SCENES.map((scene) => {
        const chosen = menu.cafe?.filmDishes?.[scene.key];
        const dish = menu.dishes.find((d) => d._id === chosen) || menu.dishes.find((d) => d.name.toLowerCase() === scene.dish.toLowerCase()) || null;
        const [first, second] = twoVoices(dish?.name || scene.dish);
        return { ...scene, dish, first, second };
    }), [menu]);
}

export default function Hero() {
    const { menu, currency, quickAdd, openDish } = useSite();
    const scenes = useScenes(menu);
    const root = useRef(null);
    const stage = useRef(null);
    const canvas = useRef(null);
    const [ready, setReady] = useState(false);
    const [mode, setMode] = useState('waiting'); // waiting | film | still (no 3D on this device)
    const [active, setActive] = useState(null);

    useEffect(() => {
        const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        let scene, closed = false;
        const cleanups = [];

        (async () => {
            const probe = document.createElement('canvas').getContext('webgl2');
            probe?.getExtension('WEBGL_lose_context')?.loseContext();
            if (reduced || !probe || !window.createImageBitmap) return setMode('still');
            const { default: HeroScene } = await import('./scene');
            if (closed) return;
            const network = navigator.connection;
            try {
                scene = new HeroScene(canvas.current, { onReady: () => setReady(true), coarse: Boolean(network?.saveData || /2g/.test(network?.effectiveType || '')) });
            } catch {
                return setMode('still');
            }
            setMode('film');

            const onScroll = () => {
                const box = root.current.getBoundingClientRect();
                const progress = Math.min(1, Math.max(0, -box.top / (box.height - stage.current.offsetHeight)));
                scene.setProgress(progress);
                stage.current.style.setProperty('--away', Math.min(1, (progress * LENGTH) / 26).toFixed(3));
                setActive(sceneAt(progress));
            };
            onScroll();
            const visible = new IntersectionObserver(([entry]) => (entry.isIntersecting && !document.hidden ? scene.start() : scene.stop()));
            visible.observe(root.current);
            const size = new ResizeObserver(() => { scene.resize(); onScroll(); });
            size.observe(canvas.current);
            const onVisibility = () => {
                const box = root.current.getBoundingClientRect();
                if (document.hidden) scene.stop();
                else if (box.bottom > 0 && box.top < window.innerHeight) scene.start();
            };
            const onPointer = (e) => { if (e.pointerType === 'mouse') scene.setTilt((e.clientX / window.innerWidth) * 2 - 1, (e.clientY / window.innerHeight) * 2 - 1); };
            let origin;
            const onTilt = (e) => {
                if (e.gamma == null) return;
                origin ??= [e.gamma, e.beta];
                origin = [origin[0] * 0.995 + e.gamma * 0.005, origin[1] * 0.995 + e.beta * 0.005];
                scene.setTilt((e.gamma - origin[0]) / 22, (e.beta - origin[1]) / 22);
            };
            window.addEventListener('scroll', onScroll, { passive: true });
            window.addEventListener('pointermove', onPointer, { passive: true });
            window.addEventListener('deviceorientation', onTilt);
            document.addEventListener('visibilitychange', onVisibility);
            cleanups.push(() => {
                visible.disconnect();
                size.disconnect();
                window.removeEventListener('scroll', onScroll);
                window.removeEventListener('pointermove', onPointer);
                window.removeEventListener('deviceorientation', onTilt);
                document.removeEventListener('visibilitychange', onVisibility);
            });
        })();

        return () => {
            closed = true;
            cleanups.forEach((c) => c());
            scene?.dispose();
        };
    }, []);

    const jump = (scene) => {
        const box = root.current;
        window.scrollTo({ top: box.offsetTop + progressAt((scene.hold[0] + scene.hold[1]) / 2) * (box.offsetHeight - stage.current.offsetHeight), behavior: 'smooth' });
    };

    return (
        <section ref={root} className={styles.hero} data-mode={mode} style={{ '--length': LENGTH }} aria-label="BROWSE">
            <div ref={stage} className={styles.stage} data-ready={ready || undefined} data-scene={active || undefined}>
                <Logo className={styles.drawn} title="">
                    {/* Without 3D: the matcha seen through the leaf of the O */}
                    {mode === 'still' && <image className={styles.through} href={filmImage(0)} x="271" y="23" width="86" height="117" preserveAspectRatio="xMidYMid slice" />}
                </Logo>
                <canvas ref={canvas} className={styles.canvas} aria-hidden="true" />
                <div className={styles.sky} aria-hidden="true" />
                <div className={styles.shade} aria-hidden="true" />
                <Logo className={styles.mark} />

                <div className={styles.welcome}>
                    <Title as="h1" size="xl" first="Coffee, brunch" second="all-day & sweets" />
                    <div className={styles.actions}>
                        <NavLink href="/carte" className="btn btn--creme">Voir la carte</NavLink>
                        <button type="button" className={`btn btn--nu ${styles.enter}`} onClick={() => jump(scenes[0])}><Leaf className={styles.cue} /> Entrer</button>
                    </div>
                </div>

                <ol className={styles.scenes}>
                    {scenes.map((scene) => (
                        <li key={scene.key} className={styles.scene} data-on={active === scene.key || undefined}>
                            <Title as="h2" size="l" first={scene.first} second={scene.second} />
                            {scene.dish && (
                                <div className={styles.buy}>
                                    <button type="button" className="btn btn--creme" tabIndex={active === scene.key ? 0 : -1} onClick={(e) => quickAdd(scene.dish, e.currentTarget)}>
                                        <Plus size={20} aria-hidden="true" /> Ajouter · {money(scene.dish.price, currency)}
                                    </button>
                                    <button type="button" className="btn btn--nu" tabIndex={active === scene.key ? 0 : -1} onClick={() => openDish(scene.dish._id)}>Détails</button>
                                </div>
                            )}
                        </li>
                    ))}
                </ol>

                <nav className={styles.steps} aria-label="Scènes du film">
                    {scenes.map((scene) => (
                        <button key={scene.key} type="button" aria-label={scene.label} aria-current={active === scene.key || undefined} onClick={() => jump(scene)}><Leaf /></button>
                    ))}
                </nav>
            </div>
        </section>
    );
}
