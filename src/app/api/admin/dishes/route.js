import { revalidateTag } from 'next/cache';
import { handler, ok, requireManager, HttpError } from '@/lib/api';
import { byPosition } from '@/lib/by-position';
import { normalizeDish } from '@/lib/dishes';
import { MENU_TAG } from '@/lib/menu';
import Dish from '@/models/Dish';

export const GET = handler(async () => {
    const { restaurantId } = await requireManager();
    return ok((await Dish.find({ restaurant: restaurantId }).lean()).sort(byPosition));
});

export const POST = handler(async (request) => {
    const { restaurantId, access } = await requireManager({ write: true });
    const count = await Dish.countDocuments({ restaurant: restaurantId });
    if (access.maxDishes != null && count >= access.maxDishes) {
        throw new HttpError(403, `Votre offre permet ${access.maxDishes} produits.`, 'plan_limit');
    }
    const data = await normalizeDish(await request.json(), restaurantId);
    const dish = new Dish({ restaurant: restaurantId, position: count });
    Object.entries(data).forEach(([key, value]) => dish.set(key, value)); // "collection" is a reserved name for documents
    await dish.save();
    revalidateTag(MENU_TAG, { expire: 0 });
    return ok(dish, 201);
});
