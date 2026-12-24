import { revalidateTag } from 'next/cache';
import { handler, ok, requireManager, sanitize, assertId, HttpError } from '@/lib/api';
import { MENU_TAG } from '@/lib/menu';

const refresh = () => revalidateTag(MENU_TAG, { expire: 0 });

/** List / create / update / delete, always limited to this café. */
export function listRoutes(Model, { fields, order }) {
    return {
        GET: handler(async () => {
            const { restaurantId } = await requireManager();
            return ok((await Model.find({ restaurant: restaurantId }).lean()).sort(order));
        }),
        POST: handler(async (request) => {
            const { restaurantId } = await requireManager({ write: true });
            const doc = await Model.create({ ...sanitize(await request.json(), fields), restaurant: restaurantId });
            refresh();
            return ok(doc, 201);
        }),
    };
}

export function itemRoutes(Model, { fields, onDelete }) {
    return {
        PATCH: handler(async (request, { params }) => {
            const { restaurantId } = await requireManager({ write: true });
            const { id } = await params;
            assertId(id);
            const doc = await Model.findOneAndUpdate(
                { _id: id, restaurant: restaurantId },
                { $set: sanitize(await request.json(), fields) },
                { returnDocument: 'after', runValidators: true },
            );
            if (!doc) throw new HttpError(404, 'Élément introuvable.');
            refresh();
            return ok(doc);
        }),
        DELETE: handler(async (request, { params }) => {
            const { restaurantId } = await requireManager({ write: true });
            const { id } = await params;
            assertId(id);
            const doc = await Model.findOneAndDelete({ _id: id, restaurant: restaurantId });
            if (!doc) throw new HttpError(404, 'Élément introuvable.');
            await onDelete?.(doc);
            refresh();
            return ok({ deleted: id });
        }),
    };
}
