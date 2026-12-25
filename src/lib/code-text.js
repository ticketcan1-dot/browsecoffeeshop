// No vowels (no accidental words) and no look-alikes (0/O, 1/I/L, 2/Z, 5/S, 8/B)
export const ALPHABET = 'CDFGHJKMNPQRTVWX34679';

/** "k7-mx " or a full link -> "K7MX" */
export function readCode(text) {
    const raw = String(text || '');
    const fromLink = raw.match(/[?&]c=([^&#]+)/i);
    return (fromLink ? decodeURIComponent(fromLink[1]) : raw).toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 12);
}

/** Length of the code held by an access card. */
export const BADGE_LENGTH = 16;

/** The code of an access card, from its link ("…/acces#CODE") or its barcode ("CODE"). Null for anything else. */
export function readBadge(text, loose = false) {
    const [, code] = String(text || '').trim().toUpperCase().match(loose ? /([0-9A-Z]{16})$/ : /(?:^|#)([0-9A-Z]{16})$/) || [];
    return code && [...code].every((c) => ALPHABET.includes(c)) ? code : null;
}

/** The code of a customer's cart. Null for anything else. */
export const readCart = (text) => { const code = readCode(text); return looksLikeCode(code) ? code : null; };

export const looksLikeCode = (code) => code.length >= 4 && code.length <= 5 && [...code].every((c) => ALPHABET.includes(c));
