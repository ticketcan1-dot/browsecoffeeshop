import { handler, ok, requireManager } from '@/lib/api';
import { dayKey, daysOf, monthKeys, shiftMonth, OPENS } from '@/lib/cafe-day';
import { CAFE_TIME_ZONE } from '@/lib/site';
import Order from '@/models/Order';

const DAY = 24 * 3600e3;
const sold = { $ne: 'cancelled' };
const sum = (rows) => rows.reduce((t, r) => ({ total: t.total + r.total, count: t.count + r.count }), { total: 0, count: 0 });
const kept = (rows) => rows.filter((r) => r.status !== 'cancelled');

/** What a period brought in: cancelled orders are counted apart and never add to the amounts. */
function summary(rows) {
    const { total, count } = sum(kept(rows));
    const waiters = {}, status = {};
    for (const r of rows) {
        status[r.status] = (status[r.status] || 0) + r.count;
        if (r.status === 'cancelled') continue;
        const w = waiters[r.waiter || ''] ||= { name: r.waiter || 'Sans serveur', total: 0, count: 0 };
        w.total += r.total;
        w.count += r.count;
    }
    return { total, count, average: count ? total / count : 0, status, waiters: Object.values(waiters).sort((a, b) => b.total - a.total) };
}

export const GET = handler(async (request) => {
    const { restaurant, restaurantId } = await requireManager();
    const today = dayKey(new Date()), yesterday = dayKey(new Date(Date.now() - DAY)), current = today.slice(0, 7);
    const asked = new URL(request.url).searchParams.get('month') || '';
    const month = /^\d{4}-(0[1-9]|1[0-2])$/.test(asked) && asked < current ? asked : current;
    const before = shiftMonth(month, -1);
    const months = monthKeys(current, 12);

    // The café's own calendar: its time zone, and days that end at 5 in the morning
    const withDay = { $set: { day: { $dateToString: { date: { $subtract: ['$createdAt', OPENS] }, format: '%Y-%m-%d', timezone: CAFE_TIME_ZONE } } } };
    const since = (key) => ({ $gte: new Date(new Date(`${key.length === 7 ? `${key}-01` : key}T00:00:00Z`).getTime() - DAY) });
    const best = (inside, from) => Order.aggregate([
        { $match: { restaurant: restaurantId, status: sold, createdAt: since(from) } }, withDay, { $match: { day: inside } },
        { $unwind: '$items' },
        { $group: { _id: '$items.name', count: { $sum: '$items.quantity' }, total: { $sum: '$items.price' } } },
        { $sort: { count: -1, total: -1, _id: 1 } }, { $limit: 8 }, { $project: { _id: 0, name: '$_id', count: 1, total: 1 } },
    ]);

    const [rows, byMonth, first, bestToday, bestMonth] = await Promise.all([
        Order.aggregate([
            { $match: { restaurant: restaurantId, createdAt: since(before < yesterday ? before : yesterday) } }, withDay,
            { $match: { $or: [{ day: { $gte: before, $lt: `${month}-99` } }, { day: { $gte: yesterday } }] } },
            { $group: { _id: { day: '$day', status: '$status', waiter: '$servedBy' }, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
            { $project: { _id: 0, day: '$_id.day', status: '$_id.status', waiter: '$_id.waiter', total: 1, count: 1 } },
        ]),
        Order.aggregate([
            { $match: { restaurant: restaurantId, status: sold, createdAt: since(months[0]) } }, withDay,
            { $group: { _id: { $substrBytes: ['$day', 0, 7] }, total: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
        ]),
        Order.findOne({ restaurant: restaurantId }).sort({ createdAt: 1 }).select('createdAt').lean(),
        best(today, today),
        best({ $gte: month, $lt: `${month}-99` }, month),
    ]);

    const inMonth = (key) => rows.filter((r) => r.day.startsWith(key));
    const thisMonth = inMonth(month);
    // The month in progress is compared with the same number of days of the month before
    const until = month === current ? today.slice(8) : '31';
    return ok({
        currency: restaurant.currency || 'DH',
        today: { day: today, ...summary(rows.filter((r) => r.day === today)), best: bestToday },
        yesterday: sum(kept(rows.filter((r) => r.day === yesterday))),
        month: {
            key: month, current: month === current, ...summary(thisMonth), best: bestMonth,
            before: { key: before, ...sum(kept(inMonth(before)).filter((r) => r.day.slice(8) <= until)) },
            days: daysOf(month).map((day) => ({ day, future: day > today, ...sum(kept(thisMonth.filter((r) => r.day === day))) })),
        },
        months: months.map((key) => { const m = byMonth.find((x) => x._id === key); return { key, total: m?.total || 0, count: m?.count || 0 }; }),
        first: first ? dayKey(first.createdAt).slice(0, 7) : current,
    });
});
