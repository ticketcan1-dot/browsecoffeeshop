import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { revalidateTag } from 'next/cache';
import { handler, ok, requireManager, HttpError } from '@/lib/api';
import { saveFile } from '@/lib/gridfs';
import { MENU_TAG } from '@/lib/menu';
import { COLLECTIONS, DISHES, SUPPLEMENTS, TABLES } from '@/lib/demo';
import Collection from '@/models/Collection';
import Dish from '@/models/Dish';
import Supplement from '@/models/Supplement';
import Table from '@/models/Table';

export const maxDuration = 60;

// Fills an empty café with the example menu. Never touches a café that already has products.
export const POST = handler(async () => {
    const { restaurant, restaurantId, user } = await requireManager({ write: true });
    if (await Dish.exists({ restaurant: restaurantId })) throw new HttpError(409, 'La carte contient déjà des produits.');

    const photos = {};
    for (const name of new Set([...DISHES, ...COLLECTIONS].map((x) => x.image))) {
        const data = await readFile(path.join(process.cwd(), 'public', 'demo', `${name}.webp`));
        photos[name] = `/api/media/${await saveFile({ filename: `${name}.webp`, contentType: 'image/webp', data, metadata: { owner: user.id } })}`;
    }

    const upsert = (Model, name, data) => Model.findOneAndUpdate({ restaurant: restaurantId, name }, { $setOnInsert: data }, { upsert: true, returnDocument: 'after' });
    const supplements = {}, collections = {};
    for (const { key, name, price } of SUPPLEMENTS) supplements[key] = (await upsert(Supplement, name, { price, isActive: true }))._id;
    for (const [position, { key, name, description, image }] of COLLECTIONS.entries()) {
        collections[key] = (await upsert(Collection, name, { description, image: photos[image], isActive: true, position }))._id;
    }
    await Dish.collection.insertMany(DISHES.map((d, position) => ({
        ...d,
        restaurant: restaurantId,
        collection: collections[d.collection],
        image: photos[d.image],
        images: [],
        supplements: d.supplements.map((s) => supplements[s]),
        ingredients: d.ingredients.map((name) => ({ name, quantity: '' })),
        isActive: true,
        position,
        createdAt: new Date(Date.now() + position),
        updatedAt: new Date(),
    })));
    if (!await Table.exists({ restaurant: restaurantId })) {
        await Table.insertMany(Array.from({ length: TABLES }, (_, i) => ({ restaurant: restaurantId, number: String(i + 1), capacity: 4 })));
    }
    if (!restaurant.description) {
        restaurant.description = 'Coffee, Brunch All-Day & Sweets';
        await restaurant.save();
    }
    revalidateTag(MENU_TAG, { expire: 0 });
    return ok({ dishes: DISHES.length, collections: COLLECTIONS.length }, 201);
});
