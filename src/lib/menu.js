import { unstable_cache } from 'next/cache';
import dbConnect, { connected } from '@/lib/db';
import { byPosition } from '@/lib/by-position';
import { exampleMenu } from '@/lib/demo';
import { publicRestaurant, HttpError } from '@/lib/api';
import Collection from '@/models/Collection';
import Dish from '@/models/Dish';
import Supplement from '@/models/Supplement';

export const MENU_TAG = 'menu';

const id = (v) => (v ? String(v) : null);

async function readMenu() {
    await dbConnect();
    let found;
    try {
        found = await publicRestaurant();
    } catch (error) {
        if (error instanceof HttpError) return { available: false, reason: error.message, cafe: null, collections: [], dishes: [] };
        throw error;
    }
    const { restaurant: r, access } = found;
    const [collections, dishes, supplements] = await Promise.all([
        Collection.find({ restaurant: r._id }).lean(),
        Dish.find({ restaurant: r._id, isActive: { $ne: false } }).lean(),
        Supplement.find({ restaurant: r._id, isActive: { $ne: false } }).lean(),
    ]);
    collections.sort(byPosition);
    dishes.sort(byPosition);
    const extras = new Map(supplements.map((s) => [id(s._id), { _id: id(s._id), name: s.name, price: s.price, image: s.image || null }]));
    const visible = new Map(collections.map((c) => [id(c._id), c.isActive !== false])); // unknown = deleted collection

    return {
        available: true,
        cafe: {
            name: r.name, description: r.description || '', address: r.address || '', city: r.city || '', phone: r.phone || '',
            currency: r.currency || 'DH', openingHours: r.openingHours || '', instagram: r.instagram || '',
            coverImage: r.coverImage || '', acceptsOrders: access.canOrder,
            filmDishes: Object.fromEntries([...(r.filmDishes || [])].map(([scene, dish]) => [scene, id(dish)])),
        },
        collections: collections.filter((c) => c.isActive !== false).map((c) => ({ _id: id(c._id), name: c.name, description: c.description || '', image: c.image || '' })),
        dishes: dishes
            // A product whose collection is hidden is hidden too
            .filter((d) => visible.get(id(d.collection)) !== false)
            .map((d) => ({
                _id: id(d._id),
                name: d.name,
                description: d.description,
                price: d.price,
                image: d.image,
                images: d.images || [],
                collection: visible.has(id(d.collection)) ? id(d.collection) : null,
                sizes: (d.sizes || []).map((s) => ({ name: s.name, price: s.price || 0 })),
                supplements: (d.supplements || []).map((s) => extras.get(id(s))).filter(Boolean),
                prepTime: d.prepTime ?? null,
                ingredients: (d.ingredients || []).map((i) => ({ name: i.name, quantity: i.quantity || '' })),
                allergens: d.allergens || [],
                tags: d.tags || [],
                calories: d.calories ?? null,
            })),
    };
}

/**
 * The public menu. Kept for 30 seconds: the same database can also be edited from the
 * "restaurant" project, which cannot tell this site that something changed.
 */
const cachedMenu = unstable_cache(readMenu, ['menu'], { tags: [MENU_TAG], revalidate: 30 });

export const getMenu = async () => (connected() ? cachedMenu() : exampleMenu());
