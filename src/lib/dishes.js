import Collection from '@/models/Collection';
import Supplement from '@/models/Supplement';
import { HttpError } from '@/lib/api';
import { placeholderPhoto } from '@/lib/placeholder';

const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(Number(v)) ? undefined : Number(v));
const list = (v) => (Array.isArray(v) ? v : String(v || '').split(',')).map((s) => String(s).trim()).filter(Boolean).slice(0, 40);
const text = (v) => String(v ?? '').trim();

/** Turns the admin form into a clean product (same rules as the "restaurant" project, without 3D). */
export async function normalizeDish(body, restaurantId, { partial = false } = {}) {
    const data = {};
    const has = (key) => Object.hasOwn(body || {}, key);

    for (const key of ['name', 'description', 'image']) if (has(key)) data[key] = text(body[key]);
    if (has('isActive')) data.isActive = Boolean(body.isActive);
    if (has('position')) data.position = num(body.position) ?? 0;
    if (has('price')) data.price = num(body.price);
    if (has('prepTime')) data.prepTime = num(body.prepTime) ?? null;
    if (has('calories')) data.calories = num(body.calories) ?? null;
    if (has('images')) data.images = list(body.images).slice(0, 12);
    if (has('allergens')) data.allergens = list(body.allergens);
    if (has('tags')) data.tags = list(body.tags);
    if (has('sizes')) {
        data.sizes = (body.sizes || []).filter((s) => text(s?.name)).map((s) => ({ name: text(s.name), price: num(s.price) ?? 0 }));
        if (new Set(data.sizes.map((s) => s.name)).size !== data.sizes.length) throw new HttpError(400, 'Deux tailles portent le même nom.');
    }
    if (has('ingredients')) {
        data.ingredients = (body.ingredients || []).map((i) => (typeof i === 'string' ? { name: i } : i))
            .filter((i) => text(i?.name)).map((i) => ({ name: text(i.name), quantity: text(i.quantity) }));
    }
    if (has('collection')) {
        if (!body.collection) data.collection = null;
        else if (await Collection.exists({ _id: body.collection, restaurant: restaurantId })) data.collection = body.collection;
        else throw new HttpError(400, 'Cette collection n’existe plus.');
    }
    if (has('supplements')) {
        const ids = [...new Set((body.supplements || []).map((s) => String(s?._id || s)))];
        const found = ids.length ? await Supplement.countDocuments({ _id: { $in: ids }, restaurant: restaurantId }) : 0;
        if (found !== ids.length) throw new HttpError(400, 'Un supplément n’existe plus.');
        data.supplements = ids;
    }

    if ((!partial || has('name')) && !data.name) throw new HttpError(400, 'Donnez un nom à ce produit.');
    if ((!partial || has('description')) && !data.description) throw new HttpError(400, 'Ajoutez une courte description.');
    if ((!partial || has('price')) && !(data.price >= 0)) throw new HttpError(400, 'Indiquez un prix.');
    if ((!partial || has('image')) && !data.image) data.image = await placeholderPhoto(restaurantId);
    return data;
}
