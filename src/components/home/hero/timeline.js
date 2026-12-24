import { FRAMES, SCENES } from '@/content/film';

/** How far to scroll (in hundredths of a screen height) to reach a frame of the original video. */
const MARKS = [[0, 0], [72, 34], [108, 60], [146, 92], [186, 120], [250, 168], [284, 192], [314, 220], [358, 254], [404, 287]];
export const LENGTH = MARKS.at(-1)[0];

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const smooth = (t) => { const x = clamp(t); return x * x * x * (x * (6 * x - 15) + 10); };

// The pace changes gently at each mark (monotone cubic curve): the film never jerks
const paces = MARKS.slice(1).map(([at, frame], i) => (frame - MARKS[i][1]) / (at - MARKS[i][0]));
const slopes = MARKS.map((_, i) => (i === 0 ? paces[0] : i === paces.length ? paces.at(-1) : (2 * paces[i - 1] * paces[i]) / (paces[i - 1] + paces[i])));

/** Scroll progress (0 to 1) -> frame of the original video. */
export function frameAt(progress) {
    const x = clamp(progress) * LENGTH;
    let i = 0;
    while (i < paces.length - 1 && MARKS[i + 1][0] <= x) i++;
    const width = MARKS[i + 1][0] - MARKS[i][0], t = (x - MARKS[i][0]) / width, u = 1 - t;
    return MARKS[i][1] * (1 + 2 * t) * u * u + slopes[i] * width * t * u * u + MARKS[i + 1][1] * t * t * (3 - 2 * t) - slopes[i + 1] * width * t * t * u;
}

/** Scroll progress at which a frame is shown (used to jump to a scene). */
export function progressAt(frame) {
    let [low, high] = [0, 1];
    for (let k = 0; k < 24; k++) {
        const middle = (low + high) / 2;
        if (frameAt(middle) < frame) low = middle; else high = middle;
    }
    return low;
}

/** Frame of the original video -> position in the list of images (with decimals). */
export function imageAt(frame) {
    let i = 0;
    while (i < FRAMES.length - 2 && FRAMES[i + 1] <= frame) i++;
    return i + clamp((frame - FRAMES[i]) / (FRAMES[i + 1] - FRAMES[i]));
}

/** The scene whose caption is on screen, or null. */
export const sceneAt = (progress) => {
    const frame = frameAt(progress);
    return SCENES.find((s) => frame >= s.hold[0] && frame <= s.hold[1])?.key || null;
};

/** The number of the scene shown at a frame, or of the nearest one. */
export function nearestScene(frame) {
    const away = SCENES.map((s) => Math.max(s.hold[0] - frame, frame - s.hold[1], 0));
    return away.indexOf(Math.min(...away));
}

/** 0 during a scene, 1 between two scenes, when the picture fills the whole screen. */
export function openAt(frame) {
    for (let i = 1; i < SCENES.length; i++) {
        const from = SCENES[i - 1].hold[1], to = SCENES[i].hold[0];
        if (frame > from - 8 && frame < to + 4) return smooth((frame - from + 8) / 28) * smooth((to + 4 - frame) / 24);
    }
    return 0;
}
