import { DataTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, Texture } from 'three';
import { FRAMES, IDLE, filmImage } from '@/content/film';

const COUNT = FRAMES.length;

/**
 * Loading order: the idle loop first, then one image out of 8, 4, 2, 1: the film is usable very early.
 * As soon as the whole film exists roughly (one out of 8), the scene being watched goes first: see `hurry`.
 */
function loadingOrder(coarse) {
    const order = [];
    const add = (i) => { if (!order.includes(i)) order.push(i); };
    FRAMES.forEach((frame, i) => { if (frame >= IDLE[0] && frame <= IDLE[1]) add(i); });
    for (const step of coarse ? [8, 4] : [8, 4, 2, 1]) for (let i = 0; i < COUNT; i += step) add(i);
    add(COUNT - 1);
    return order;
}

/**
 * The film as a list of images. Compressed images stay in memory; only the few around the
 * current position are decoded, so phones are never short of memory.
 */
export default class Film {
    constructor({ coarse = false, mipmaps = false, onFirst } = {}) {
        this.blobs = new Array(COUNT);
        this.bitmaps = new Map();
        this.decoding = new Set();
        this.abort = new AbortController();
        this.onFirst = onFirst;
        this.last = 0;
        const grey = new DataTexture(new Uint8Array([92, 3, 21, 255]), 1, 1);
        grey.needsUpdate = true;
        this.empty = grey;
        this.slots = Array.from({ length: 6 }, () => {
            const texture = new Texture();
            texture.colorSpace = SRGBColorSpace;
            texture.minFilter = mipmaps ? LinearMipmapLinearFilter : LinearFilter;
            texture.magFilter = LinearFilter;
            texture.generateMipmaps = mipmaps;
            return { texture, index: -1, used: 0 };
        });
        this.clock = 0;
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
            this.onFirst?.();
            this.onFirst = null;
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

    nearestBitmap(x) {
        let best = -1, distance = Infinity;
        for (const i of this.bitmaps.keys()) {
            const d = Math.abs(i - x);
            if (d < distance) { best = i; distance = d; }
        }
        return best;
    }

    texture(i) {
        let slot = this.slots.find((s) => s.index === i);
        if (!slot) {
            const bitmap = this.bitmaps.get(i);
            if (!bitmap) return null;
            slot = this.slots.reduce((a, b) => (b.used < a.used ? b : a));
            slot.index = i;
            slot.texture.image = bitmap;
            slot.texture.needsUpdate = true;
        }
        slot.used = ++this.clock;
        return slot.texture;
    }

    /** The two images around `x` and how much of the second one to show. */
    at(x) {
        const clamped = Math.max(0, Math.min(COUNT - 1, x));
        this.prepare(clamped);
        const i = Math.min(COUNT - 2, Math.floor(clamped));
        const a = this.texture(i), b = this.texture(i + 1);
        if (a && b) return [a, b, clamped - i];
        const near = this.nearestBitmap(clamped);
        const one = a || b || (near >= 0 && this.texture(near)) || this.slots.find((s) => s.index >= 0)?.texture || this.empty;
        return [one, one, 0];
    }

    dispose() {
        this.abort.abort();
        for (const bitmap of this.bitmaps.values()) bitmap.close();
        this.bitmaps.clear();
        this.slots.forEach((s) => s.texture.dispose());
        this.empty.dispose();
    }
}
