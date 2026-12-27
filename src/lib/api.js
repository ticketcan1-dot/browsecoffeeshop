import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import dbConnect, { connected } from '@/lib/db';
import User from '@/models/User';
import Restaurant from '@/models/Restaurant';
import StaffMember from '@/models/StaffMember';
import mongoose from 'mongoose';
import { getSettings, accessFor } from '@/lib/subscription';
import { SITE_ORIGIN, SITE_SLUG } from '@/lib/site';

export class HttpError extends Error {
    constructor(status, message, code) {
        super(message);
        this.status = status;
        this.code = code;
    }
}

export const ok = (data, status = 200) => NextResponse.json({ success: true, data }, { status });

/** The time spent on the server, visible in the browser's tools: to see at once what is slow. */
function timed(response, start) {
    response.headers.set('Server-Timing', `app;dur=${Math.round(performance.now() - start)}`);
    return response;
}

/** Wraps a route handler: connects to the database and turns thrown errors into JSON responses. */
export function handler(fn) {
    return async (request, ctx) => {
        const start = performance.now();
        try {
            if (!connected()) throw new HttpError(503, 'Carte d’exemple : les codes arrivent dès que la base de données est reliée.', 'example');
            await dbConnect();
            return timed(await fn(request, ctx), start);
        } catch (error) {
            const status = error instanceof HttpError ? error.status
                : error?.name === 'ValidationError' || error?.name === 'CastError' || error instanceof SyntaxError ? 400
                    : error?.code === 11000 ? 409 : 500;
            if (status === 500) console.error(error);
            const message = error?.code === 11000 ? 'Ce nom existe déjà.'
                : error?.name === 'ValidationError' ? Object.values(error.errors || {})[0]?.message || 'Formulaire incomplet.'
                    : status === 500 ? 'Le serveur a rencontré un problème. Réessayez.' : error.message;
            return timed(NextResponse.json({ success: false, error: message, code: typeof error?.code === 'string' ? error.code : undefined }, { status }), start);
        }
    };
}

export const siteRestaurant = () => Restaurant.findOne({ slug: SITE_SLUG });

/**
 * The café and what its manager may do, with the same rules as the "restaurant" project:
 * approved account, live subscription, restrictions set by the super-admin.
 */
export async function requireManager({ write = false } = {}) {
    const user = (await auth())?.user;
    if (user?.role !== 'superadmin' && user?.role !== 'manager') throw new HttpError(401, 'Connectez-vous pour continuer.');

    const [restaurant, settings] = await Promise.all([siteRestaurant(), getSettings()]);
    if (!restaurant) throw new HttpError(404, `Le café « ${SITE_SLUG} » n’existe pas encore dans la base.`, 'setup');

    // Signed in with a card that has been changed or switched off since
    const cardChanged = (active, version) => user.badge && !(active && version === user.badge);
    const CHANGED = 'Ce code de connexion a été changé. Connectez-vous à nouveau.';

    if (user.role === 'superadmin') {
        if (cardChanged(restaurant.adminBadgeActive, restaurant.adminBadgeVersion)) throw new HttpError(401, CHANGED);
        return { user: { id: 'superadmin', name: 'Administrateur' }, restaurant, restaurantId: restaurant._id, access: { ...accessFor(restaurant, settings), canEdit: true, maxDishes: null }, superadmin: true, account: null };
    }

    const account = await User.findById(user.id);
    if (!account || account.status !== 'approved') throw new HttpError(403, 'Votre compte n’est pas (ou plus) validé.');
    if (cardChanged(account.badgeActive, account.badgeVersion)) throw new HttpError(401, CHANGED);
    if (!account.restaurant?.equals(restaurant._id)) throw new HttpError(403, 'Ce compte gère un autre établissement.');
    if (restaurant.status !== 'approved') throw new HttpError(403, 'Établissement non validé.');
    const access = accessFor(restaurant, settings);
    if (write && !access.canEdit) {
        throw access.live
            ? new HttpError(402, 'Votre compte est en lecture seule.', 'read_only')
            : new HttpError(402, 'Votre abonnement a expiré : la carte ne peut plus être modifiée.', 'subscription_expired');
    }
    return { user: { id: account._id.toString(), name: account.name }, restaurant, restaurantId: restaurant._id, access, superadmin: false, account };
}

export async function requireSuperAdmin() {
    const user = (await auth())?.user;
    if (user?.role !== 'superadmin') throw new HttpError(401, 'Réservé à l’administrateur.');
}

/** A waiter with a connected phone, or the manager. */
export async function requireStaff() {
    const user = (await auth())?.user;
    if (user?.role !== 'staff') return requireManager();
    const [member, restaurant] = await Promise.all([StaffMember.findById(user.id), siteRestaurant()]);
    if (!member?.isActive || member.sessionVersion !== user.sessionVersion || !restaurant || !member.restaurant.equals(restaurant._id)) {
        throw new HttpError(401, 'Votre accès a changé. Demandez votre code au responsable.');
    }
    return { user: { id: member._id.toString(), name: member.name }, restaurant, restaurantId: restaurant._id, waiter: member };
}

/** The orders this person may see and change: a waiter's own ones, all of them for a manager. */
export const ordersOf = ({ restaurantId, waiter }) => ({
    restaurant: restaurantId,
    // Orders older than the `staff` field only hold the waiter's name
    ...(waiter && { $or: [{ staff: waiter._id }, { staff: null, servedBy: waiter.name }] }),
});

/** The café as customers see it: approved, with a live subscription. */
export async function publicRestaurant() {
    const [restaurant, settings] = await Promise.all([siteRestaurant(), getSettings()]);
    if (!restaurant || restaurant.status !== 'approved') throw new HttpError(404, 'La carte n’est pas encore en ligne.', 'unavailable');
    const access = accessFor(restaurant, settings);
    if (!access.live) throw new HttpError(404, 'La carte est momentanément indisponible.', 'unavailable');
    return { restaurant, access };
}

/** Strips the fields a browser must never set directly. */
export function sanitize(body, allowed) {
    return Object.fromEntries(Object.entries(body || {}).filter(([key]) => allowed.includes(key)));
}

export function assertId(id) {
    if (!mongoose.isValidObjectId(id)) throw new HttpError(400, 'Identifiant invalide.');
}

/** Public address of the site, used inside the QR codes. */
export function siteOrigin(headers) {
    if (SITE_ORIGIN) return SITE_ORIGIN;
    const host = headers.get('x-forwarded-host') || headers.get('host');
    const proto = headers.get('x-forwarded-proto') || (/^(localhost|127\.)/.test(host || '') ? 'http' : 'https');
    return `${proto}://${host}`;
}
