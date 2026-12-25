import { handler, ok, requireManager, assertId, siteOrigin, HttpError } from '@/lib/api';
import { staffBadge, staffLink, staffPin } from '@/lib/badges';
import StaffMember from '@/models/StaffMember';

async function member(params, restaurantId, change) {
    const { id } = await params;
    assertId(id);
    const mine = { _id: id, restaurant: restaurantId };
    const doc = await (change ? StaffMember.findOneAndUpdate(mine, change, { returnDocument: 'after' }) : StaffMember.findOne(mine));
    if (!doc) throw new HttpError(404, 'Personne introuvable.');
    return doc;
}

const card = (doc, request) => ({ _id: doc._id, name: doc.name, pin: staffPin(doc), link: staffLink(siteOrigin(request.headers), staffBadge(doc)) });

// The waiter's code and QR code, as often as needed.
export const GET = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager();
    const doc = await member(params, restaurantId);
    if (!doc.isActive) throw new HttpError(409, 'Cette personne n’a plus accès.');
    return ok(card(doc, request));
});

// New code: the old one stops working and every connected phone is signed out.
export const POST = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    return ok(card(await member(params, restaurantId, { $set: { isActive: true, tries: 0 }, $unset: { lockedUntil: 1, lastSeenAt: 1 }, $inc: { accessVersion: 1, sessionVersion: 1 } }), request));
});

// Remove access: every connected phone is signed out.
export const PATCH = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    return ok(await member(params, restaurantId, { $set: { isActive: false }, $inc: { sessionVersion: 1 } }));
});

export const DELETE = handler(async (request, { params }) => {
    const { restaurantId } = await requireManager({ write: true });
    const { id } = await params;
    assertId(id);
    await StaffMember.deleteOne({ _id: id, restaurant: restaurantId });
    return ok({ deleted: id });
});
