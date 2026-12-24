import { handler, ok, requireManager, assertId, siteOrigin, HttpError } from '@/lib/api';
import { keyedHash, randomCode } from '@/lib/codes';
import StaffMember from '@/models/StaffMember';

const DAY = 24 * 60 * 60 * 1000;

async function member(params, restaurantId, change) {
    const { id } = await params;
    assertId(id);
    const doc = await StaffMember.findOneAndUpdate({ _id: id, restaurant: restaurantId }, change, { returnDocument: 'after' });
    if (!doc) throw new HttpError(404, 'Personne introuvable.');
    return doc;
}

// New access: a one-time code valid for 24 hours, shown once as a QR code.
export const POST = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    const code = randomCode(8);
    const doc = await member(params, restaurantId, { $set: { accessHash: keyedHash(code), accessExpiresAt: new Date(Date.now() + DAY), isActive: true } });
    return ok({ name: doc.name, code, link: `${siteOrigin(request.headers)}/serveur/acces?c=${code}`, expiresAt: doc.accessExpiresAt });
});

// Remove access: every connected phone is signed out.
export const PATCH = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    return ok(await member(params, restaurantId, { $set: { isActive: false }, $unset: { accessHash: 1, accessExpiresAt: 1 }, $inc: { sessionVersion: 1 } }));
});

export const DELETE = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    const { id } = await params;
    assertId(id);
    await StaffMember.deleteOne({ _id: id, restaurant: restaurantId });
    return ok({ deleted: id });
});
