import { createHmac } from 'node:crypto';
import { ALPHABET, BADGE_LENGTH } from './code-text';

/*
 * Access codes are calculated from the site's secret, the person and a version number: nothing secret is
 * stored in the database, the manager can show a card again at any time, and raising the version cancels it.
 */
function digest(kind, id, version) {
    const secret = process.env.AUTH_SECRET || process.env.NEXTAUTH_SECRET;
    if (!secret) throw new Error('AUTH_SECRET is missing');
    return BigInt(`0x${createHmac('sha256', secret).update(`browse-access:${kind}:${id}:${version || 0}`).digest('hex')}`);
}

/** The long code held by a QR code or a barcode: enough on its own. */
function longCode(kind, id, version) {
    let rest = digest(kind, id, version);
    const base = BigInt(ALPHABET.length);
    return Array.from({ length: BADGE_LENGTH }, () => {
        const letter = ALPHABET[Number(rest % base)];
        rest /= base;
        return letter;
    }).join('');
}

export const staffBadge = (member) => longCode('staff-badge', member._id, member.accessVersion);
/** Six digits, typed after choosing one's name. */
export const staffPin = (member) => String(digest('staff-pin', member._id, member.accessVersion) % 1000000n).padStart(6, '0');

export const managerBadge = (id, version) => longCode('manager-badge', id, version);

/** Where the badge of the person signed in is kept: their account, or the café for the administrator. */
export const badgeState = ({ superadmin, account, restaurant }) => (superadmin
    ? { doc: restaurant, id: 'superadmin', version: restaurant.adminBadgeVersion || 0, active: Boolean(restaurant.adminBadgeActive), fields: ['adminBadgeVersion', 'adminBadgeActive'] }
    : { doc: account, id: account._id.toString(), version: account.badgeVersion || 0, active: Boolean(account.badgeActive), fields: ['badgeVersion', 'badgeActive'] });

// The code stays after the "#": browsers never send that part, so it is not kept in any server's log.
export const staffLink = (origin, code) => `${origin}/serveur/acces#${code}`;
export const managerLink = (origin, code) => `${origin}/admin/acces#${code}`;
