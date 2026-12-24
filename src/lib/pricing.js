import mongoose from 'mongoose';
import Dish from '@/models/Dish';
import Supplement from '@/models/Supplement';
import { HttpError } from '@/lib/api';

const cents = (v) => Math.round(v * 100) / 100;

/** Keeps only references from what the browser sent: never a name or a price. */
export function cleanItems(raw) {
    if (!Array.isArray(raw) || !raw.length) throw new HttpError(400, 'Votre panier est vide.');
    return raw.slice(0, 50).map((i) => {
        if (!mongoose.isValidObjectId(i?.dish)) throw new HttpError(400, 'Produit invalide.');
        return {
            dish: String(i.dish),
            quantity: Math.max(1, Math.min(50, parseInt(i.quantity, 10) || 1)),
            size: i.size ? String(i.size).slice(0, 60) : null,
            supplements: (Array.isArray(i.supplements) ? i.supplements : []).filter((s) => mongoose.isValidObjectId(s)).map(String).slice(0, 30),
        };
    });
}

/**
 * Prices a cart from the menu, exactly like the "restaurant" project:
 * (base price + size + supplements) × quantity.
 */
export async function priceItems(items, restaurantId) {
    const [dishes, supplements] = await Promise.all([
        Dish.find({ _id: { $in: items.map((i) => i.dish) }, restaurant: restaurantId, isActive: { $ne: false } }).lean(),
        Supplement.find({ restaurant: restaurantId, isActive: { $ne: false } }).lean(),
    ]);
    const lines = items.map((item) => {
        const dish = dishes.find((d) => d._id.equals(item.dish));
        const wanted = (item.supplements || []).map(String);
        const key = [String(item.dish), item.size || '', [...wanted].sort().join('+')].join('|');
        if (!dish) return { key, dish: String(item.dish), quantity: item.quantity, unavailable: true, name: '', price: 0 };
        const size = item.size ? (dish.sizes || []).find((s) => s.name === item.size) : null;
        const extras = supplements.filter((s) => wanted.includes(String(s._id)) && (dish.supplements || []).some((d) => d.equals(s._id)));
        const unit = cents(dish.price + (size?.price || 0) + extras.reduce((t, s) => t + s.price, 0));
        return {
            key,
            dish: String(dish._id),
            name: dish.name,
            image: dish.image,
            quantity: item.quantity,
            size: size ? { name: size.name, price: size.price || 0 } : null,
            supplements: extras.map((s) => ({ _id: String(s._id), name: s.name, price: s.price })),
            unit,
            price: cents(unit * item.quantity),
        };
    });
    return { lines, total: cents(lines.reduce((t, l) => t + l.price, 0)) };
}
