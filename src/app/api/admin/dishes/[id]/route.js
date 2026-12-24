import { revalidateTag } from 'next/cache';
import { handler, ok, requireManager, assertId, HttpError } from '@/lib/api';
import { normalizeDish } from '@/lib/dishes';
import { MENU_TAG } from '@/lib/menu';
import Dish from '@/models/Dish';

export const PATCH = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    const { id } = await params;
    assertId(id);
    const data = await normalizeDish(await request.json(), restaurantId, { partial: true });
    const dish = await Dish.findOneAndUpdate({ _id: id, restaurant: restaurantId }, { $set: data }, { returnDocument: 'after', runValidators: true });
    if (!dish) throw new HttpError(404, 'Produit introuvable.');
    revalidateTag(MENU_TAG, { expire: 0 });
    return ok(dish);
});

export const DELETE = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    const { id } = await params;
    assertId(id);
    const dish = await Dish.findOneAndDelete({ _id: id, restaurant: restaurantId });
    if (!dish) throw new HttpError(404, 'Produit introuvable.');
    revalidateTag(MENU_TAG, { expire: 0 });
    return ok({ deleted: id });
});
