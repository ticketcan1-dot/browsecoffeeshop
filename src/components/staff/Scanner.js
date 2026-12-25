'use client';
import { useEffect, useRef, useState } from 'react';
import { Flashlight, FlashlightOff } from 'lucide-react';
import { readCart } from '@/lib/code-text';
import styles from './Scanner.module.css';

// Part of the picture that is read, and at which size. Small pictures are read six times faster, and
// much better in a dark room (the camera's grain disappears); the last look is for a code far away.
const LOOKS = [[0.66, 380], [1, 380], [0.66, 300], [1, 620]];

/** The phone's own reader when it has one, otherwise a reader in JavaScript (iPhone). */
async function makeReader() {
    if ('BarcodeDetector' in window) {
        try {
            const formats = await window.BarcodeDetector.getSupportedFormats();
            if (formats.includes('qr_code')) {
                const detector = new window.BarcodeDetector({ formats: ['qr_code', 'code_128'].filter((f) => formats.includes(f)) });
                return async (video) => (await detector.detect(video)).map((found) => found.rawValue);
            }
        } catch { /* use the other reader */ }
    }
    const { default: jsQR } = await import('jsqr');
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d', { willReadFrequently: true });
    let turn = 0;
    return async (video) => {
        const { videoWidth: w, videoHeight: h } = video;
        const [share, size] = LOOKS[turn++ % LOOKS.length];
        const side = Math.min(w, h) * share;
        canvas.width = canvas.height = size;
        context.imageSmoothingQuality = 'high';
        context.drawImage(video, (w - side) / 2, (h - side) / 2, side, side, 0, 0, size, size);
        const found = jsQR(context.getImageData(0, 0, size, size).data, size, size, { inversionAttempts: 'dontInvert' });
        return found ? [found.data] : [];
    };
}

const PROBLEMS = {
    NotAllowedError: 'La caméra est bloquée. Autorisez-la dans les réglages du navigateur.',
    NotFoundError: 'Pas de caméra sur cet appareil.',
    NotReadableError: 'La caméra est déjà utilisée par une autre application.',
};
const CART = { aim: 'Visez le code du client', wrong: 'Ce n’est pas un code de panier BROWSE.', otherwise: 'Tapez le code du client.' };

export default function Scanner({ onCode, paused, read = readCart, texts = CART }) {
    const video = useRef(null);
    const track = useRef(null);
    const state = useRef({ paused, onCode, read, texts });
    const [problem, setProblem] = useState(null);
    const [live, setLive] = useState(false);
    const [torch, setTorch] = useState(null); // null: this phone has none
    const [hint, setHint] = useState(null);
    const [attempt, setAttempt] = useState(0);
    useEffect(() => { state.current = { paused, onCode, read, texts }; });

    useEffect(() => {
        let closed = false, stream, timer;
        const el = video.current;

        const start = async () => {
            if (!navigator.mediaDevices?.getUserMedia) throw Object.assign(new Error(), { name: 'NotFoundError' });
            const [camera, look] = await Promise.all([
                navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 1280 } } }),
                makeReader(),
            ]);
            stream = camera;
            if (closed) return stream.getTracks().forEach((t) => t.stop());
            track.current = stream.getVideoTracks()[0];
            if (track.current.getCapabilities?.().torch) setTorch(false);
            el.srcObject = stream;
            await el.play().catch(() => {});
            setLive(true);

            const next = async () => {
                if (closed) return;
                if (!state.current.paused && !document.hidden && el.readyState >= 2) {
                    const found = await look(el).catch(() => []);
                    if (closed) return;
                    const code = found.map((text) => state.current.read(text)).find(Boolean);
                    if (code) {
                        navigator.vibrate?.(35);
                        setHint(null);
                        state.current.onCode(code);
                    } else if (found.length) setHint(state.current.texts.wrong);
                }
                timer = setTimeout(next, 70);
            };
            next();
        };
        start().catch((e) => { if (!closed) setProblem(`${PROBLEMS[e.name] || 'La caméra ne démarre pas.'} ${state.current.texts.otherwise}`); });

        return () => {
            closed = true;
            clearTimeout(timer);
            stream?.getTracks().forEach((t) => t.stop());
            track.current = null;
        };
    }, [attempt]);

    const light = async () => {
        const next = !torch;
        await track.current?.applyConstraints({ advanced: [{ torch: next }] }).then(() => setTorch(next)).catch(() => setTorch(null));
    };

    return (
        <div className={styles.scanner} data-live={live || undefined}>
            <video ref={video} className={styles.video} muted playsInline aria-label="Image de la caméra" />
            {problem ? (
                <div className={styles.problem}>
                    <p>{problem}</p>
                    <button type="button" className="btn btn--ligne" onClick={() => { setProblem(null); setAttempt((n) => n + 1); }}>Réessayer la caméra</button>
                </div>
            ) : (
                <>
                    <div className={styles.frame} data-paused={paused || undefined}><span className={styles.beam} /></div>
                    <p className={styles.hint} role="status">{hint || texts.aim}</p>
                </>
            )}
            {torch !== null && !problem && (
                <button type="button" className={styles.torch} onClick={light} aria-pressed={torch} aria-label="Lampe">
                    {torch ? <Flashlight size={22} /> : <FlashlightOff size={22} />}
                </button>
            )}
        </div>
    );
}
