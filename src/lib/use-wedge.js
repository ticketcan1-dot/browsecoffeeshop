'use client';
import { useEffect, useRef } from 'react';
import { looksLikeCode, readCode } from '@/lib/code-text';

/**
 * Shop barcode readers type the code very fast, like a keyboard, then press Enter.
 * They often expect a US keyboard: the physical keys are read too, so that an AZERTY computer works.
 */
export function useWedge(onCode) {
    const callback = useRef(onCode);
    useEffect(() => { callback.current = onCode; });
    useEffect(() => {
        let typed = '', keys = '', last = 0;
        const down = (event) => {
            if (event.target.closest?.('input, textarea, select') || event.ctrlKey || event.metaKey || event.altKey) return;
            const now = performance.now();
            if (now - last > 90) typed = keys = '';
            last = now;
            if (event.key === 'Enter') {
                const code = [readCode(typed), readCode(keys)].find(looksLikeCode);
                typed = keys = '';
                if (code) {
                    event.preventDefault();
                    callback.current(code);
                }
                return;
            }
            if (event.key.length === 1) typed += event.key;
            keys += event.code.match(/^(?:Key|Digit)(\w)$/)?.[1] || '';
        };
        window.addEventListener('keydown', down);
        return () => window.removeEventListener('keydown', down);
    }, []);
}
