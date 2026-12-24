'use client';
import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useDragControls } from 'framer-motion';
import { Check, Clock, Minus, Plus, X } from 'lucide-react';
import { cart } from '@/lib/cart';
import { money, twoVoices } from '@/lib/format';
import Title from '@/components/brand/Title';
import Photo from '@/components/Photo';
import { useSite } from '@/components/site/Site';
import styles from './ProductSheet.module.css';

const EASE = [0.22, 1, 0.36, 1];

function Sheet({ dish, onClose }) {
    const { currency } = useSite();
    const dialog = useRef(null);
    const photo = useRef(null);
    const drag = useDragControls();
    const [size, setSize] = useState(dish.sizes[0]?.name || null);
    const [extras, setExtras] = useState([]);
    const [quantity, setQuantity] = useState(1);
    const [view, setView] = useState(0);
    const photos = [dish.image, ...dish.images];
    const [first, second] = twoVoices(dish.name);

    const chosenSize = dish.sizes.find((s) => s.name === size) || null;
    const chosenExtras = dish.supplements.filter((s) => extras.includes(s._id));
    const total = (dish.price + (chosenSize?.price || 0) + chosenExtras.reduce((t, s) => t + s.price, 0)) * quantity;

    useEffect(() => {
        const el = dialog.current;
        const before = document.activeElement;
        const page = document.documentElement;
        el.showModal();
        page.style.overflow = 'hidden';
        return () => {
            page.style.overflow = '';
            el.close();
            before?.focus?.({ preventScroll: true });
        };
    }, []);

    const add = () => {
        const rect = photo.current.getBoundingClientRect();
        cart.add({ dish, size: chosenSize, supplements: chosenExtras, quantity });
        onClose();
        window.dispatchEvent(new CustomEvent('browse:added', { detail: { image: dish.image, rect: { left: rect.left + rect.width / 2 - 40, top: Math.max(90, rect.top + rect.height / 2), width: 80, height: 80 } } }));
    };

    return (
        <dialog ref={dialog} className={styles.dialog} aria-labelledby="product-name" onCancel={(e) => { e.preventDefault(); onClose(); }}>
            <motion.div className={styles.back} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }} />
            <motion.div
                className={styles.sheet}
                initial={{ y: '100%' }}
                animate={{ y: 0, transition: { duration: 0.6, ease: EASE } }}
                exit={{ y: '105%', transition: { duration: 0.32, ease: [0.5, 0, 0.8, 0.4] } }}
                drag="y" dragControls={drag} dragListener={false} dragConstraints={{ top: 0, bottom: 0 }} dragElastic={{ top: 0.02, bottom: 0.9 }}
                onDragEnd={(e, info) => { if (info.offset.y > 130 || info.velocity.y > 650) onClose(); }}
            >
                <div className={styles.scroll}>
                    <div ref={photo} className={styles.photo} onPointerDown={(e) => { if (e.pointerType !== 'mouse') drag.start(e); }}>
                        <motion.div key={view} className={styles.fill} initial={{ scale: 1.12, opacity: view ? 0 : 1 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 1.1, ease: EASE }}>
                            <Photo src={photos[view]} alt={dish.name} sizes="(min-width: 900px) 520px, 100vw" priority />
                        </motion.div>
                        <span className={styles.grip} aria-hidden="true" />
                        {photos.length > 1 && (
                            <div className={styles.views}>
                                {photos.map((src, i) => <button key={src} type="button" aria-label={`Photo ${i + 1}`} aria-current={i === view || undefined} onClick={() => setView(i)} onPointerDown={(e) => e.stopPropagation()} />)}
                            </div>
                        )}
                    </div>

                    <div className={styles.body}>
                        <div id="product-name"><Title size="l" first={first} second={second} className={styles.title} /></div>
                        <p className={styles.description}>{dish.description}</p>
                        <p className={styles.facts}>
                            {dish.prepTime > 0 && <span><Clock size={17} aria-hidden="true" /> {dish.prepTime} min</span>}
                            {dish.calories > 0 && <span>{dish.calories} kcal</span>}
                            {dish.tags.filter((t) => t !== 'Signature').map((t) => <span key={t}>{t}</span>)}
                        </p>

                        {dish.sizes.length > 0 && (
                            <fieldset className={styles.choice}>
                                <legend>Taille</legend>
                                <div className={styles.sizes}>
                                    {dish.sizes.map((s) => (
                                        <label key={s.name}>
                                            <input type="radio" name="size" checked={size === s.name} onChange={() => setSize(s.name)} />
                                            <span>{s.name}<small>{money(dish.price + s.price, currency)}</small></span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}

                        {dish.supplements.length > 0 && (
                            <fieldset className={styles.choice}>
                                <legend>Envie d’un plus ?</legend>
                                <div className={styles.extras}>
                                    {dish.supplements.map((s) => (
                                        <label key={s._id}>
                                            <input type="checkbox" checked={extras.includes(s._id)} onChange={() => setExtras((list) => (list.includes(s._id) ? list.filter((x) => x !== s._id) : [...list, s._id]))} />
                                            <span className={styles.box} aria-hidden="true"><Check size={16} strokeWidth={3} /></span>
                                            <span>{s.name}</span>
                                            <span className={styles.plus}>+ {money(s.price, currency)}</span>
                                        </label>
                                    ))}
                                </div>
                            </fieldset>
                        )}

                        {(dish.ingredients.length > 0 || dish.allergens.length > 0) && (
                            <dl className={styles.details}>
                                {dish.ingredients.length > 0 && <div><dt>Dedans</dt><dd>{dish.ingredients.map((i) => (i.quantity ? `${i.name} (${i.quantity})` : i.name)).join(', ')}</dd></div>}
                                {dish.allergens.length > 0 && <div><dt>Allergènes</dt><dd>{dish.allergens.join(', ')}</dd></div>}
                            </dl>
                        )}
                    </div>
                </div>

                <div className={styles.foot}>
                    <div className={styles.stepper} role="group" aria-label="Quantité">
                        <button type="button" aria-label="Un de moins" disabled={quantity === 1} onClick={() => setQuantity((q) => q - 1)}><Minus size={20} /></button>
                        <output aria-live="polite">{quantity}</output>
                        <button type="button" aria-label="Un de plus" disabled={quantity === 50} onClick={() => setQuantity((q) => q + 1)}><Plus size={20} /></button>
                    </div>
                    <button type="button" className={`btn ${styles.add}`} onClick={add}>Ajouter · {money(total, currency)}</button>
                </div>
                <button type="button" className={styles.close} onClick={onClose} aria-label="Fermer"><X size={22} /></button>
            </motion.div>
        </dialog>
    );
}

export default function ProductSheet({ dish, onClose }) {
    return <AnimatePresence>{dish && <Sheet key={dish._id} dish={dish} onClose={onClose} />}</AnimatePresence>;
}
