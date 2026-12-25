import { CAFE_TIME_ZONE } from '@/lib/site';

/** A day of work goes from 5 in the morning to 5 the next morning. */
export const OPENS = 5 * 3600e3;

const calendar = new Intl.DateTimeFormat('en-CA', { timeZone: CAFE_TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });

/** The café's day of a moment: "2026-03-14". */
export const dayKey = (date) => calendar.format(new Date(date.getTime() - OPENS));

/** "2026-01", -1 -> "2025-12" */
export function shiftMonth(key, by) {
    const [year, month] = key.split('-').map(Number);
    return new Date(Date.UTC(year, month - 1 + by, 1)).toISOString().slice(0, 7);
}

/** The last `count` months, the oldest first. */
export const monthKeys = (last, count) => Array.from({ length: count }, (_, i) => shiftMonth(last, i - count + 1));

export function daysOf(key) {
    const [year, month] = key.split('-').map(Number);
    return Array.from({ length: new Date(Date.UTC(year, month, 0)).getUTCDate() }, (_, i) => `${key}-${String(i + 1).padStart(2, '0')}`);
}
