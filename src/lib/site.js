/** The café shown by this site: its slug in the shared database. */
export const SITE_SLUG = (process.env.RESTAURANT_SLUG || 'browse').trim().toLowerCase();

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
