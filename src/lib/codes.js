import { createHmac, randomInt, randomBytes, timingSafeEqual } from 'node:crypto';
import { ALPHABET, readCode } from './code-text';

export { readCode };

export const randomCode = (length) => Array.from({ length }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
export const randomSecret = () => randomBytes(24).toString('base64url');

export const keyedHash = (value) => createHmac('sha256', process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET || 'browse').update(String(value)).digest('hex');

export function sameSecret(a, b) {
    const x = Buffer.from(String(a || '')), y = Buffer.from(String(b || ''));
    return x.length > 0 && x.length === y.length && timingSafeEqual(x, y);
}
