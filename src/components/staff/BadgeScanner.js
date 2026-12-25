'use client';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { readBadge } from '@/lib/code-text';
import Scanner from './Scanner';
import styles from './Door.module.css';

const TEXTS = {
    aim: 'Visez votre QR code',
    wrong: 'Ce n’est pas un code de connexion.',
    otherwise: 'Connectez-vous sans la caméra.',
};

/** The camera, full screen, to sign in with a card. `onCode` returns what went wrong, or nothing. */
export default function BadgeScanner({ onCode, onClose }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const refused = useRef(null); // the refused card may still be in front of the camera
    const back = useRef(null);
    useEffect(() => { back.current?.focus({ preventScroll: true }); }, []);

    const read = async (code) => {
        if (refused.current === code) return;
        setBusy(true);
        setError(null);
        const problem = await onCode(code);
        if (!problem) return;
        refused.current = code;
        setError(problem);
        setBusy(false);
    };
    return (
        <div className={styles.camera} role="dialog" aria-modal="true" aria-label="Scanner mon QR code">
            <Scanner onCode={read} paused={busy} read={readBadge} texts={TEXTS} />
            <div className={styles.under}>
                {error && <p className={styles.error} role="alert">{error}</p>}
                {busy && <p role="status">Connexion…</p>}
                <button ref={back} type="button" className="btn btn--creme" onClick={onClose}><ArrowLeft size={20} aria-hidden="true" /> Retour</button>
            </div>
        </div>
    );
}
