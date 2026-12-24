// No vowels (no accidental words) and no look-alikes (0/O, 1/I/L, 2/Z, 5/S, 8/B)
export const ALPHABET = 'CDFGHJKMNPQRTVWX34679';

/** "k7-mx " or a full link -> "K7MX" */
export function readCode(text) {
    const raw = String(text || '');
    const fromLink = raw.match(/[?&]c=([^&#]+)/i);
    return (fromLink ? decodeURIComponent(fromLink[1]) : raw).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 12);
}

export const looksLikeCode = (code) => code.length >= 4 && code.length <= 5 && [...code].every((c) => ALPHABET.includes(c));
