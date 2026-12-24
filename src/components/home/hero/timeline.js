import { FRAMES, IDLE, INSIDE, SCENES } from '@/content/film';

/**
 * How far to scroll for each part of the film. `length` is in hundredths of a screen height.
 * Between two marks the film moves at a constant pace.
 */
const DIVE = 85;
const MARKS = [];
{
    let at = DIVE;
    const mark = (frame, length) => { at += length; MARKS.push({ at, frame }); };
    MARKS.push({ at: DIVE, frame: INSIDE });
    mark(SCENES[0].from, 32);
    SCENES.forEach((scene, i) => {
        mark(scene.hold[0], i === 2 ? 46 : 34);
        mark(scene.hold[1], 46);
    });
    mark(FRAMES.at(-1), 44);
}

export const LENGTH = MARKS.at(-1).at; // the whole hero, in hundredths of a screen
export const DIVE_END = DIVE / LENGTH;

const between = (x, a, b) => (x - a) / (b - a || 1);

/** Frame of the original video -> position in the list of images (with decimals). */
export function imageAt(frame) {
    let i = 0;
    while (i < FRAMES.length - 2 && FRAMES[i + 1] <= frame) i++;
    return i + Math.max(0, Math.min(1, between(frame, FRAMES[i], FRAMES[i + 1])));
}

/** Scroll progress (0 to 1) -> frame of the original video. */
export function frameAt(progress) {
    const x = progress * LENGTH;
    if (x <= MARKS[0].at) return IDLE[1] + (MARKS[0].frame - IDLE[1]) * Math.max(0, between(x, DIVE * 0.45, DIVE));
    for (let i = 0; i < MARKS.length - 1; i++) {
        if (x <= MARKS[i + 1].at) return MARKS[i].frame + (MARKS[i + 1].frame - MARKS[i].frame) * between(x, MARKS[i].at, MARKS[i + 1].at);
    }
    return MARKS.at(-1).frame;
}

/** Scroll progress at which a frame is shown (used to jump to a scene). */
export function progressAt(frame) {
    for (let i = 0; i < MARKS.length - 1; i++) {
        if (frame <= MARKS[i + 1].frame) return (MARKS[i].at + (MARKS[i + 1].at - MARKS[i].at) * between(frame, MARKS[i].frame, MARKS[i + 1].frame)) / LENGTH;
    }
    return 1;
}

/** The scene whose caption is on screen, or null. */
export function sceneAt(progress) {
    if (progress <= DIVE_END) return null;
    const frame = frameAt(progress);
    return SCENES.find((s) => frame >= s.hold[0] - 6 && frame <= s.hold[1] + 5)?.key || null;
}

/** How much the picture is moved up at a frame, eased in and out around each scene. */
export function raiseAt(frame) {
    let raise = 0;
    for (const s of SCENES) {
        if (!s.raise) continue;
        const t = Math.max(0, Math.min(1, between(frame, s.from, s.hold[0]), between(frame, s.to, s.hold[1])));
        raise = Math.max(raise, s.raise * t * t * (3 - 2 * t));
    }
    return raise;
}
