import { FRAMES, GLASS, MOTION, SCENES, filmFile } from '@/content/film';
import Film from './film';
import { FRAGMENT, VERTEX } from './shader';
import { frameAt, imageAt, mix, nearestScene, openAt, smooth } from './timeline';

const TALL = 16 / 9;
const PAIRS = FRAMES.length - 1;
const TURN = 0.13; // radians per second, while nobody scrolls
const LEAVES = [54, 61]; // frames between which the glass, now larger than the screen, gives way to the film

const FOND = '#5f0416', NUIT = '#260109'; // the colours of the room

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
/** From one place of the picture to another: the size grows evenly, as when a camera comes closer. `hold`: the part that moves straight (0 centre, 0.5 right side). */
const travel = (a, b, t, hold) => {
    const width = a.width * (b.width / a.width) ** t;
    return { x: mix(a.x + a.width * hold, b.x + b.width * hold, t) - width * hold, y: mix(a.y, b.y, t), width };
};

/**
 * The film on the stage, drawn by the graphics chip. `poster` is the picture of the glass in the page: the film starts
 * exactly on it. `captions` is the list of the captions, one per scene: on phones the products stand above them.
 */
export default class Player {
    constructor(canvas, { poster, captions, coarse, simple, onFail, onReady }) {
        this.canvas = canvas;
        this.poster = poster;
        this.captions = captions;
        this.onReady = onReady;
        this.flat = simple ? canvas.getContext('2d', { alpha: false }) : null; // phones without WebGL: the same film, drawn simply
        this.gl = simple ? null : canvas.getContext('webgl2', { alpha: false, antialias: false, depth: false, powerPreference: 'high-performance' });
        if (!this.gl && !this.flat) throw new Error('WebGL2');
        this.progress = 0; // where the scroll is
        this.shown = 0; // where the picture is (it follows, smoothly)
        this.turn = 0;
        this.pace = 0;
        this.tilt = [0, 0];
        this.tiltTarget = [0, 0];
        this.slow = false;
        this.samples = 0;
        this.pulse = 16; // milliseconds between two images
        this.setup();
        this.onLost = (e) => {
            e.preventDefault();
            this.lost = true;
            this.despair = setTimeout(() => onFail?.(), 2500); // the graphics chip does not come back
        };
        this.onRestored = () => { clearTimeout(this.despair); this.lost = false; this.reach = null; this.hasStill = false; this.setup(); this.sendExtras(); };
        canvas.addEventListener('webglcontextlost', this.onLost);
        canvas.addEventListener('webglcontextrestored', this.onRestored);
        this.film = new Film({ coarse });
        this.loadExtras();
        this.resize();
    }

    setup() {
        const { gl } = this;
        if (this.flat) return;
        const program = gl.createProgram();
        for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
            const shader = gl.createShader(type);
            gl.shaderSource(shader, source);
            gl.compileShader(shader);
            gl.attachShader(program, shader);
        }
        gl.linkProgram(program);
        if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program) || 'shader');
        gl.useProgram(program);
        this.at = Object.fromEntries(['a', 'b', 'still', 'motion', 'size', 'box', 'blend', 'glass', 'alone', 'ease'].map((n) => [n, gl.getUniformLocation(program, n)]));
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
        const corner = gl.getAttribLocation(program, 'corner');
        gl.enableVertexAttribArray(corner);
        gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
        gl.uniform1i(this.at.a, 0);
        gl.uniform1i(this.at.b, 1);
        gl.uniform1i(this.at.still, 2);
        gl.uniform1i(this.at.motion, 3);
        this.slots = Array.from({ length: 6 }, () => ({ texture: this.newTexture(gl.TEXTURE_2D, [92, 3, 21, 255]), index: -1, used: 0 }));
        this.still = this.newTexture(gl.TEXTURE_2D, [92, 3, 21, 255]);
        this.motion = this.newTexture(gl.TEXTURE_2D_ARRAY);
        this.clock = 0;
        this.reach = null;
        this.hasStill = false;
        this.drawn = '';
    }

    newTexture(kind, pixel) {
        const { gl } = this;
        const texture = gl.createTexture();
        gl.bindTexture(kind, texture);
        for (const axis of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(kind, axis, gl.CLAMP_TO_EDGE);
        gl.texParameteri(kind, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        if (pixel) gl.texImage2D(kind, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(pixel));
        else gl.texImage3D(kind, 0, gl.RG8_SNORM, 1, 1, 1, 0, gl.RG, gl.BYTE, new Int8Array(4));
        return texture;
    }

    fill(texture, bitmap) {
        const { gl } = this;
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, bitmap);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    }

    /** The glass alone and the movement between the images. The film works without them, a little less smoothly. */
    async loadExtras() {
        const get = async (name, read) => {
            try {
                const response = await fetch(filmFile(name), { signal: this.film.abort.signal });
                return response.ok ? await read(response) : null;
            } catch { return null; }
        };
        const glass = GLASS.length && get('glass.webp', async (r) => createImageBitmap(await r.blob(), { premultiplyAlpha: 'none' }));
        const moves = get('motion.bin', (r) => r.arrayBuffer());
        this.glassPicture = await glass;
        this.sendExtras();
        this.moves = await moves;
        this.sendExtras();
    }

    sendExtras() {
        const { gl } = this;
        if (this.flat || this.lost || this.film.abort.signal.aborted) return;
        if (this.glassPicture && !this.hasStill) {
            this.fill(this.still, this.glassPicture);
            this.hasStill = true;
        }
        const [columns, rows] = MOTION;
        if (this.moves?.byteLength === PAIRS * (4 + columns * rows * 2) && !this.reach && PAIRS <= gl.getParameter(gl.MAX_ARRAY_TEXTURE_LAYERS)) {
            gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.motion);
            gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
            gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RG8_SNORM, columns, rows, PAIRS, 0, gl.RG, gl.BYTE, new Int8Array(this.moves, PAIRS * 4));
            this.reach = new Float32Array(this.moves, 0, PAIRS);
        }
        this.drawn = '';
    }

    resize() {
        const { clientWidth: w, clientHeight: h } = this.canvas;
        if (!w || !h) return;
        this.w = w;
        this.h = h;
        this.wide = w / h >= 0.9;
        this.ratio = Math.min(window.devicePixelRatio || 1, this.slow ? 1.25 : 2, Math.sqrt(4e6 / (w * h)));
        this.canvas.width = Math.round(w * this.ratio);
        this.canvas.height = Math.round(h * this.ratio);
        this.cover = { x: w / 2, y: h / 2, width: Math.max(w * (this.wide ? 1.04 : 1), h / TALL) };
        const beside = Math.max(Math.min(w * 0.54, h * 1.02), h / TALL);
        this.beside = { x: w - beside * 0.46, y: h / 2, width: beside };
        const stage = this.canvas.getBoundingClientRect(), tall = this.cover.width * TALL;
        const high = parseFloat(getComputedStyle(this.canvas.parentElement).paddingTop) + 40; // under the small logo
        this.heights = SCENES.map(({ span: [top, bottom] }, i) => {
            const low = this.captions.children[i].getBoundingClientRect().top - stage.top;
            return Math.max(Math.min(h / 2, low - (bottom - 0.5) * tall), high - (top - 0.5) * tall);
        });
        this.rest = this.wide ? this.beside : this.cover;
        if (GLASS.length) {
            const box = this.poster.getBoundingClientRect();
            const width = (box.width * 0.4898) / GLASS[0][2]; // the glass takes 0.4898 of its picture on each side of the centre
            this.rest = { x: box.left - stage.left + box.width / 2, y: box.top - stage.top + box.height / 2, width };
        }
        this.drawn = '';
    }

    setProgress(progress) { this.progress = clamp(progress); }
    setTilt(x, y) { this.tiltTarget = [clamp(x, -1, 1), clamp(y, -1, 1)]; }

    start() {
        if (this.running) return;
        this.running = true;
        this.time = performance.now();
        const loop = (now) => {
            if (!this.running) return;
            this.request = requestAnimationFrame(loop);
            this.frame(now);
        };
        this.request = requestAnimationFrame(loop);
    }

    stop() {
        this.running = false;
        cancelAnimationFrame(this.request);
    }

    /** Where the picture stands at a frame: on its place in the page, beside the text, or all over the screen. */
    place(frame, open) {
        const { rest, cover, beside, h } = this, scene = nearestScene(frame);
        if (!this.wide) return travel(rest, { ...cover, y: mix(this.heights[scene], cover.y, open) }, smooth(frame / 44), 0);
        const y = h / 2 - (SCENES[scene].focus - 0.5) * beside.width * TALL;
        return travel(travel(rest, { ...beside, y }, smooth(frame / 50), 0.5), cover, open, 0.5);
    }

    frame(now) {
        const dt = clamp((now - this.time) / 1000, 0, 0.1);
        this.watchSpeed(now - this.time);
        this.time = now;
        if (this.lost || !this.w) return;

        this.shown += (this.progress - this.shown) * (1 - Math.exp(-dt * 11));
        if (Math.abs(this.progress - this.shown) < 0.00002) this.shown = this.progress;
        this.tilt = this.tilt.map((v, i) => v + (this.tiltTarget[i] - v) * (1 - Math.exp(-dt * 4)));
        const frame = frameAt(this.shown);

        // When the finger stops, the film settles on one exact image: always sharp at rest
        const wanted = imageAt(frame);
        this.settle = clamp((this.settle ?? 1) + (Math.abs(this.progress - this.shown) > 0.00004 ? -dt * 8 : dt * 3));
        const x = mix(wanted, Math.round(wanted), smooth(this.settle));
        const [a, b, m] = this.film.at(x);

        // The glass: alone on the page, its drink turns slowly while nobody scrolls
        const alone = GLASS.length && this.hasStill ? 1 - clamp((frame - LEAVES[0]) / (LEAVES[1] - LEAVES[0])) : 0;
        this.pace += ((this.progress < 0.0005 ? 1 : 0) - this.pace) * (1 - Math.exp(-dt * 1.6));
        this.turn += this.pace * dt * TURN;
        if (this.shown === 0 && this.turn > 1.7) this.turn -= Math.PI * 2; // when the film starts, the glass goes on turning the same way
        const near = a >= 0 && Math.abs(x - a) < 2.5; // otherwise the film has not arrived yet: the still picture turns and grows alone
        this.fresh = mix(this.fresh ?? 1, near ? 0 : 1, 1 - Math.exp(-dt * 7));
        if (a < 0 && !this.hasStill) return;

        const open = openAt(frame), place = this.place(frame, open), free = this.wide ? 1 - open : 0;
        const below = this.h - place.y - (place.width * TALL) / 2; // the picture ends before the bottom of the screen
        const k = clamp(near ? a + m : x, 0, GLASS.length - 1), i = Math.min(Math.floor(k), GLASS.length - 2);
        const glass = GLASS.length > 1 ? GLASS[i].map((v, n) => mix(v, GLASS[i + 1][n], k - i)) : [0, 0, 1, 0];
        this.draw(a, b, {
            size: [this.canvas.width, this.canvas.height],
            box: [place.x + this.tilt[0] * free * 9, place.y + this.tilt[1] * free * 6, place.width].map((v) => v * this.ratio),
            blend: [m, Math.max(0, a), b === a + 1 && this.reach ? this.reach[a] : 0],
            glass: [glass[0], glass[1], glass[2], (glass[3] * Math.PI) / 180],
            alone: [alone, Math.max(a < 0 ? 1 : this.fresh, 1 - smooth(frame / 7)), this.turn * (1 - smooth(frame / 50))],
            ease: [0.3 * clamp(free * 6), clamp(below / place.width, 0, 0.08), 0.4 * clamp(1.9 - (place.width * this.ratio) / 1500, 0.3, 1)],
        });
        if (!this.announced) {
            this.announced = true;
            this.onReady?.();
        }
    }

    texture(i) {
        let slot = this.slots.find((s) => s.index === i);
        if (!slot) {
            slot = this.slots.reduce((x, y) => (y.used < x.used ? y : x));
            slot.index = i;
            this.fill(slot.texture, this.film.bitmaps.get(i));
        }
        slot.used = ++this.clock;
        return slot.texture;
    }

    draw(a, b, values) {
        const { gl, at } = this;
        const wanted = a + ' ' + b + ' ' + Object.values(values).flat().map((v) => v.toFixed(5));
        if (wanted === this.drawn) return; // nothing moved: the battery rests
        this.drawn = wanted;
        if (this.flat) return this.paint(a, b, values);
        const pictures = [a < 0 ? this.slots[0].texture : this.texture(a), b < 0 ? this.slots[0].texture : this.texture(b), this.still];
        pictures.forEach((texture, unit) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, texture); });
        gl.activeTexture(gl.TEXTURE3);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.motion);
        gl.activeTexture(gl.TEXTURE0);
        for (const [name, v] of Object.entries(values)) gl[`uniform${v.length}f`](at[name], ...v);
        gl.viewport(0, 0, this.canvas.width, this.canvas.height);
        gl.drawArrays(gl.TRIANGLES, 0, 3);
    }

    /** Without WebGL: the two images fade into each other, and the edges of the picture melt into the room. */
    paint(a, b, { size: [w, h], box: [x, y, width], blend: [m], ease: [left] }) {
        const { flat } = this, tall = width * TALL, top = y - tall / 2, start = x - width / 2;
        const room = flat.createRadialGradient(w * (w > h ? 0.66 : 0.5), h * 0.42, 0, w * (w > h ? 0.66 : 0.5), h * 0.42, h * 1.15);
        room.addColorStop(0, FOND);
        room.addColorStop(1, NUIT);
        flat.globalAlpha = 1;
        flat.fillStyle = room;
        flat.fillRect(0, 0, w, h);
        const film = this.film.bitmaps;
        if (film.has(a)) flat.drawImage(film.get(a), start, top, width, tall);
        flat.globalAlpha = m;
        if (m > 0 && film.has(b)) flat.drawImage(film.get(b), start, top, width, tall);
        const melt = (x0, y0, x1, y1, area) => {
            const fade = flat.createLinearGradient(x0, y0, x1, y1);
            fade.addColorStop(0, NUIT);
            fade.addColorStop(1, 'transparent');
            flat.fillStyle = fade;
            flat.fillRect(...area);
        };
        flat.globalAlpha = 1;
        const edge = tall * 0.14;
        if (top > 0) melt(0, top, 0, top + edge, [0, top - 1, w, edge]);
        if (top + tall < h) melt(0, top + tall, 0, top + tall - edge, [0, top + tall - edge, w, edge + 1]);
        flat.globalAlpha = clamp(left / 0.3);
        if (left > 0) melt(start, 0, start + width * 0.4, 0, [start - 1, 0, width * 0.4, h]);
    }

    /**
     * Modest phones: a slightly softer picture rather than a jerky one, but only if it really helps.
     * (A phone that saves its battery always shows 30 images per second: there, the picture stays sharp.)
     */
    watchSpeed(ms) {
        if (this.judged || !this.announced || ms > 200) return;
        this.pulse = mix(this.pulse, ms, 0.04);
        if (++this.samples < 80 || (!this.slow && this.pulse < 27)) return;
        this.judged = this.slow;
        this.slow = !this.slow || this.pulse < 27;
        this.samples = 0;
        this.pulse = 16;
        this.resize();
    }

    dispose() {
        this.stop();
        clearTimeout(this.despair);
        this.film.dispose();
        this.glassPicture?.close();
        this.canvas.removeEventListener('webglcontextlost', this.onLost);
        this.canvas.removeEventListener('webglcontextrestored', this.onRestored);
        if (this.gl) for (const texture of [this.still, this.motion, ...this.slots.map((s) => s.texture)]) this.gl.deleteTexture(texture);
    }
}
