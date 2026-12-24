'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { GripVertical, X } from 'lucide-react';
import Title from '@/components/brand/Title';
import { Leaf } from '@/components/brand/Logo';
import styles from './ui.module.css';

export function Page({ first, second, actions, children }) {
    return (
        <>
            <header className={styles.page}>
                <Title as="h1" size="m" first={first} second={second} />
                {actions && <div className={styles.actions}>{actions}</div>}
            </header>
            {children}
        </>
    );
}

export const Loading = ({ error, retry }) => (error
    ? <div className={styles.loading} role="alert"><p>{error}</p><button type="button" className="btn btn--ligne" onClick={retry}>Réessayer</button></div>
    : <div className={styles.loading} role="status" aria-label="Chargement"><Leaf /></div>);

export function Field({ label, hint, wide, as: Tag = 'label', children }) {
    return <Tag className={styles.field} data-wide={wide || undefined}><span className={styles.label}>{label}</span>{children}{hint && <small>{hint}</small>}</Tag>;
}

export function Toggle({ checked, onChange, label, disabled }) {
    return <button type="button" role="switch" aria-checked={checked} aria-label={label} disabled={disabled} className={styles.toggle} onClick={() => onChange(!checked)}><span /></button>;
}

/** Small options to tick: allergens, tags, supplements. */
export function Chips({ options, value, onChange }) {
    return (
        <div className={styles.chips}>
            {options.map(({ key, label }) => (
                <button key={key} type="button" aria-pressed={value.includes(key)} onClick={() => onChange(value.includes(key) ? value.filter((v) => v !== key) : [...value, key])}>{label}</button>
            ))}
        </div>
    );
}

/** The handle that moves a line, with a finger, a mouse or the arrow keys. */
export function Handle({ controls, label, onMove }) {
    return (
        <button
            type="button" className={styles.handle} aria-label={`Déplacer ${label}`}
            onPointerDown={(e) => { e.preventDefault(); controls.start(e); }}
            onKeyDown={(e) => { const step = { ArrowUp: -1, ArrowDown: 1 }[e.key]; if (step) { e.preventDefault(); onMove(step); } }}
        ><GripVertical size={20} aria-hidden="true" /></button>
    );
}

/** A side panel (a full page on phones). Asks before losing what was typed. */
export function Panel({ title, onClose, dirty = false, wide = false, footer, onSubmit, children }) {
    const dialog = useRef(null);
    const [asking, setAsking] = useState(false);
    const close = useCallback(() => (dirty ? setAsking(true) : onClose()), [dirty, onClose]);

    useEffect(() => {
        const el = dialog.current;
        const before = document.activeElement;
        el.showModal();
        document.documentElement.style.overflow = 'hidden';
        return () => {
            document.documentElement.style.overflow = '';
            el.close();
            before?.focus?.({ preventScroll: true });
        };
    }, []);

    const Body = onSubmit ? 'form' : 'div';
    return (
        <dialog ref={dialog} className={styles.dialog} aria-labelledby="panel-title" onCancel={(e) => { e.preventDefault(); close(); }}>
            <motion.div className={styles.back} onClick={close} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} />
            <motion.div className={styles.panel} data-wide={wide || undefined} initial={{ x: '100%' }} animate={{ x: 0 }} exit={{ x: '102%' }} transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}>
                <Body className={styles.inner} onSubmit={onSubmit && ((e) => { e.preventDefault(); onSubmit(); })}>
                    <header className={styles.top}>
                        <h2 id="panel-title">{title}</h2>
                        <button type="button" onClick={close} aria-label="Fermer"><X size={24} /></button>
                    </header>
                    <div className={styles.content}>{children}</div>
                    {asking ? (
                        <footer className={styles.foot} role="alert">
                            <p>Quitter sans enregistrer ?</p>
                            <button type="button" className="btn btn--danger" onClick={onClose}>Quitter</button>
                            <button type="button" className="btn" onClick={() => setAsking(false)}>Continuer</button>
                        </footer>
                    ) : footer && <footer className={styles.foot}>{footer}</footer>}
                </Body>
            </motion.div>
        </dialog>
    );
}

/** A button that asks once before doing something that cannot be undone. */
export function Sure({ label, question, onConfirm, disabled }) {
    const [asking, setAsking] = useState(false);
    useEffect(() => {
        if (!asking) return;
        const timer = setTimeout(() => setAsking(false), 4000);
        return () => clearTimeout(timer);
    }, [asking]);
    return (
        <button type="button" className="btn btn--danger" disabled={disabled} onClick={() => { setAsking(!asking); if (asking) onConfirm(); }}>
            {asking ? question : label}
        </button>
    );
}
