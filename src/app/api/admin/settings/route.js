import { revalidateTag } from 'next/cache';
import { handler, ok, requireManager, sanitize, HttpError } from '@/lib/api';
import { MENU_TAG } from '@/lib/menu';
import { SCENES } from '@/content/film';
import Dish from '@/models/Dish';

const FIELDS = ['name', 'description', 'address', 'city', 'phone', 'coverImage', 'currency', 'acceptsOrders', 'openingHours', 'instagram'];

const view = (r, access, superadmin) => ({
    cafe: { ...Object.fromEntries(FIELDS.map((k) => [k, r[k] ?? ''])), acceptsOrders: r.acceptsOrders !== false, filmDishes: Object.fromEntries(r.filmDishes || []) },
    access: { canEdit: access.canEdit, live: access.live, endsAt: access.subscription?.endsAt || null },
    superadmin,
});

export const GET = handler(async () => {
    const { restaurant, access, superadmin } = await requireManager();
    return ok(view(restaurant, access, superadmin));
});

export const PATCH = handler(async (request) => {
    const { restaurant, access, superadmin } = await requireManager({ write: true });
    const body = await request.json();
    Object.assign(restaurant, sanitize(body, FIELDS));
    if (body.filmDishes) {
        const wanted = Object.entries(body.filmDishes).filter(([scene, dish]) => dish && SCENES.some((s) => s.key === scene));
        const found = await Dish.countDocuments({ _id: { $in: wanted.map(([, dish]) => dish) }, restaurant: restaurant._id });
        if (found !== new Set(wanted.map(([, dish]) => String(dish))).size) throw new HttpError(400, 'Un produit du film n’existe plus.');
        restaurant.filmDishes = new Map(wanted);
    }
    await restaurant.save();
    revalidateTag(MENU_TAG, { expire: 0 });
    return ok(view(restaurant, access, superadmin));
});
