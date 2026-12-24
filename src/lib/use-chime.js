'use client';
import { useCallback, useEffect, useRef } from 'react';

/** Two soft notes for a new order. Browsers allow sound only after a first touch on the page. */
export function useChime() {
    const audio = useRef(null);
    useEffect(() => {
        const unlock = () => {
            const Context = window.AudioContext || window.webkitAudioContext;
            if (!Context) return;
            audio.current ||= new Context();
            audio.current.resume();
        };
        window.addEventListener('pointerdown', unlock);
        window.addEventListener('keydown', unlock);
        return () => {
            window.removeEventListener('pointerdown', unlock);
            window.removeEventListener('keydown', unlock);
            audio.current?.close();
            audio.current = null;
        };
    }, []);
    return useCallback(() => {
        const context = audio.current;
        if (context?.state !== 'running') return;
        [[659.25, 0], [987.77, 0.16]].forEach(([frequency, at]) => {
            const tone = context.createOscillator(), volume = context.createGain(), t = context.currentTime + at;
            tone.type = 'triangle';
            tone.frequency.value = frequency;
            volume.gain.setValueAtTime(0.0001, t);
            volume.gain.exponentialRampToValueAtTime(0.32, t + 0.02);
            volume.gain.exponentialRampToValueAtTime(0.0001, t + 0.9);
            tone.connect(volume).connect(context.destination);
            tone.start(t);
            tone.stop(t + 1);
        });
    }, []);
}
