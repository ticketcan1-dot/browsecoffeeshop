import { FRAMES, filmImage } from '@/content/film';

const COUNT = FRAMES.length;

/**
 * Loading order: the first images, then one image out of 8, 4, 2, 1: the film is usable very early.
 * As soon as the whole film exists roughly (one out of 8), the scene being watched goes first: see `hurry`.
 */
function loadingOrder(coarse) {
    const order = new Set([0, 1, 2, 3, 4, 5]);
    for (const step of coarse ? [8, 4] : [8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) order.add(i);
    return [...order.add(COUNT - 1)];
}

/**
 * The film as a list of images. Compressed images stay in memory; only the few around the
 * current position are decoded, so phones are never short of memory.
 */
export default class Film {
    constructor({ coarse = false } = {}) {
        this.blobs = new Array(COUNT);
        this.bitmaps = new Map();
        this.decoding = new Set();
        this.abort = new AbortController();
        this.last = 0;
        this.load(loadingOrder(coarse));
    }

    load(order) {
        this.queue = order;
        const next = async () => {
            while (this.queue.length && !this.abort.signal.aborted) {
                const i = this.queue.shift();
                try {
                    const response = await fetch(filmImage(i), { signal: this.abort.signal });
                    if (response.ok) this.blobs[i] = await response.blob();
                } catch { /* offline or closed: the nearest image is shown instead */ }
            }
        };
        for (let k = 0; k < 6; k++) next();
    }

    hurry(wanted) {
        if (this.queue.some((i) => i % 8 === 0)) return;
        const first = wanted.filter((i) => this.queue.includes(i));
        if (first.some((i, k) => this.queue[k] !== i)) this.queue = [...first, ...this.queue.filter((i) => !first.includes(i))];
    }

    async decode(i) {
        this.decoding.add(i);
        try {
            const bitmap = await createImageBitmap(this.blobs[i]);
            if (this.abort.signal.aborted) return bitmap.close();
            this.bitmaps.set(i, bitmap);
        } catch {
            this.blobs[i] = undefined;
        } finally {
            this.decoding.delete(i);
        }
    }

    /** Prepares the images around `x`, in the direction of the movement. */
    prepare(x) {
        const direction = x >= this.last ? 1 : -1;
        this.last = x;
        const base = direction > 0 ? Math.floor(x) : Math.ceil(x);
        const wanted = [];
        for (let k = 0; k < 9; k++) wanted.push(base + k * direction);
        wanted.push(base - direction, base - 2 * direction);
        if (this.queue.length) this.hurry(wanted);
        for (const i of wanted) {
            if (this.decoding.size >= 4) break;
            if (i < 0 || i >= COUNT || this.bitmaps.has(i) || this.decoding.has(i)) continue;
            const ready = this.blobs[i] ? i : this.nearestBlob(i);
            if (ready >= 0 && !this.bitmaps.has(ready) && !this.decoding.has(ready)) this.decode(ready);
        }
        if (this.bitmaps.size > 18) {
            for (const [i, bitmap] of this.bitmaps) {
                if (Math.abs(i - x) > 14) {
                    bitmap.close();
                    this.bitmaps.delete(i);
                }
            }
        }
    }

    nearestBlob(i) {
        for (let k = 1; k < 9; k++) {
            if (this.blobs[i - k]) return i - k;
            if (this.blobs[i + k]) return i + k;
        }
        return -1;
    }

    /** The two images around `x` and how much of the second one to show; the nearest one alone (or -1) while they are loading. */
    at(x) {
        const place = Math.max(0, Math.min(COUNT - 1, x)), i = Math.min(COUNT - 2, Math.floor(place));
        this.prepare(place);
        if (this.bitmaps.has(i) && this.bitmaps.has(i + 1)) return [i, i + 1, place - i];
        let best = -1;
        for (const k of this.bitmaps.keys()) if (best < 0 || Math.abs(k - place) < Math.abs(best - place)) best = k;
        return [best, best, 0];
    }

    dispose() {
        this.abort.abort();
        for (const bitmap of this.bitmaps.values()) bitmap.close();
        this.bitmaps.clear();
    }
}
