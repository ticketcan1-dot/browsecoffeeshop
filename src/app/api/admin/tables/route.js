import { handler, ok, requireManager, HttpError } from '@/lib/api';
import Table from '@/models/Table';

export const GET = handler(async () => {
    const { restaurantId } = await requireManager();
    const tables = await Table.find({ restaurant: restaurantId }).lean();
    return ok(tables.sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true })));
});

export const POST = handler(async (request) => {
    const { restaurantId } = await requireManager({ write: true });
    const body = await request.json();
    const number = String(body.number || '').trim().slice(0, 20);
    if (!number) throw new HttpError(400, 'Indiquez le numéro ou le nom de la table.');
    if (await Table.exists({ restaurant: restaurantId, number })) throw new HttpError(409, `La table ${number} existe déjà.`);
    return ok(await Table.create({ restaurant: restaurantId, number, capacity: Math.max(1, Number(body.capacity) || 4) }), 201);
});
