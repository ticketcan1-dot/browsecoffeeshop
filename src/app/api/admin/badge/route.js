import { handler, ok, requireManager, siteOrigin } from '@/lib/api';
import { badgeState, managerBadge, managerLink } from '@/lib/badges';

const card = (state, request) => {
    const code = managerBadge(state.id, state.version);
    return { code, link: managerLink(siteOrigin(request.headers), code) };
};

async function change(found, active) {
    const { doc, version, fields: [versionField, activeField] } = badgeState(found);
    await doc.updateOne({ $set: { [versionField]: version + (active ? 1 : 0), [activeField]: active } });
    return { ...badgeState(found), version: version + (active ? 1 : 0) };
}

// The manager's own card. Null until they create one.
export const GET = handler(async (request) => {
    const state = badgeState(await requireManager());
    return ok(state.active ? card(state, request) : null);
});

// New card: the old one stops working, and the devices it had connected are signed out.
export const POST = handler(async (request) => ok(card(await change(await requireManager(), true), request)));

export const DELETE = handler(async () => {
    await change(await requireManager(), false);
    return ok(null);
});
