/** The café shown by this site: its slug in the shared database. */
export const SITE_SLUG = (process.env.RESTAURANT_SLUG || 'browse').trim().toLowerCase();

/** Hosting servers run on universal time: the hours written by the server use the café's. */
export const CAFE_TIME_ZONE = process.env.CAFE_TIME_ZONE || 'Africa/Casablanca';

/** Public address of the site (APP_URL), typed with or without "https://". Null when it is not set. */
export const SITE_ORIGIN = (() => {
    const typed = (process.env.APP_URL || '').trim();
    if (!typed) return null;
    try {
        return new URL(/^https?:\/\//i.test(typed) ? typed : `https://${typed}`).origin;
    } catch {
        return null;
    }
})();

export const TAGLINE = 'Coffee, Brunch All-Day & Sweets';

/** Order statuses are the ones of the "restaurant" project; only the café wording changes. */
export const ORDER_STATUS = {
    pending: { label: 'Reçue', next: 'preparing', action: 'Lancer la préparation' },
    confirmed: { label: 'Reçue', next: 'preparing', action: 'Lancer la préparation' },
    preparing: { label: 'En préparation', next: 'out-for-delivery', action: 'Commande prête' },
    'out-for-delivery': { label: 'Prête', next: 'delivered', action: 'Commande servie' },
    delivered: { label: 'Servie' },
    cancelled: { label: 'Annulée' },
};

export const TAKEAWAY = 'À EMPORTER';
