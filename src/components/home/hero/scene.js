import {
    AmbientLight, CanvasTexture, DirectionalLight, ExtrudeGeometry, Group, HemisphereLight, Mesh, MeshLambertMaterial, MeshStandardMaterial,
    NoToneMapping, PCFShadowMap, PMREMGenerator, Path, PerspectiveCamera, PlaneGeometry, Scene, ShaderMaterial, Shape,
    ShapeGeometry, SpotLight, Vector2, WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { LEAF, LETTERS, LOGO_HEIGHT, LOGO_WIDTH } from '@/content/logo';
import { IDLE } from '@/content/film';
import Film from './film';
import { DIVE_END, frameAt, imageAt, raiseAt } from './timeline';

// The centre of the leaf (the opening of the O) is the origin of the scene.
const LEAF_CENTER = [313.9, 81.45];
const LEAF_HALF = [39.4, 55.2];
const O_WIDTH = 150;
const DEPTH = 24;
const FILM_Z = -34;
const FILM_RATIO = 9 / 16;
const FOV = 30;
const TAN = Math.tan((FOV * Math.PI) / 360);

/** Same framing as the drawn logo under the canvas, so that one replaces the other without a jump. */
export const opening = (portrait) => ({ share: portrait ? 0.86 : 0.7, lift: portrait ? 0.14 : 0.12 });

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const mix = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * t * (t * (6 * t - 15) + 10);
const easeOut = (t) => 1 - (1 - t) ** 4;

/** Reads the simple path commands (M, L, C, Z) of the traced logo. */
function draw(d, target) {
    for (const [, command, values] of d.matchAll(/([MLCZ])([^MLCZ]*)/g)) {
        const n = (values.match(/-?[\d.]+/g) || []).map(Number);
        const p = n.map((v, i) => (i % 2 ? LEAF_CENTER[1] - v : v - LEAF_CENTER[0]));
        if (command === 'M') target.moveTo(...p);
        else if (command === 'L') target.lineTo(...p);
        else if (command === 'C') for (let i = 0; i < p.length; i += 6) target.bezierCurveTo(...p.slice(i, i + 6));
        else target.closePath();
    }
    return target;
}

/** Light coming through a café window: drawn very small, blurred by the enlargement. */
function windowLight() {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    const c = canvas.getContext('2d');
    c.fillStyle = '#8d8279';
    c.fillRect(0, 0, 48, 48);
    c.translate(24, 24);
    c.rotate(-0.5);
    c.fillStyle = '#ffffff';
    for (const [x, w] of [[-30, 15], [-12, 15], [6, 15], [24, 12]]) c.fillRect(x, -40, w, 80);
    c.fillStyle = 'rgba(120, 108, 98, .55)';
    c.fillRect(-40, -3, 80, 3.4);
    c.fillRect(-40, 17, 80, 3.4);
    return new CanvasTexture(canvas);
}

export default class HeroScene {
    constructor(canvas, { onReady, coarse, still }) {
        this.canvas = canvas;
        this.onReady = onReady;
        this.renderer = new WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
        this.renderer.toneMapping = NoToneMapping;
        this.renderer.shadowMap.enabled = true;
        this.renderer.shadowMap.type = PCFShadowMap;
        this.renderer.setClearColor(0x3a010d);
        this.camera = new PerspectiveCamera(FOV, 1, 0.5, 9000);
        this.scene = new Scene();
        this.still = still;
        this.progress = 0;       // where the scroll is
        this.shown = 0;          // where the picture is (it follows, smoothly)
        this.tilt = new Vector2();
        this.tiltTarget = new Vector2();
        this.intro = 0;
        this.idle = 0;
        this.slow = 0;
        this.build();
        this.film = new Film({ coarse, mipmaps: true, onFirst: () => { this.hasFilm = true; } });
        this.resize();
    }

    build() {
        const { scene } = this;
        this.world = new Group();
        scene.add(this.world);

        // Glazed cream letters
        const cream = new MeshStandardMaterial({ color: '#e9dac2', roughness: 0.46, metalness: 0 });
        this.letters = LETTERS.map((letter, i) => {
            const shape = draw(letter.outer, new Shape());
            shape.holes = letter.holes.map((h) => draw(h, new Path()));
            const raw = new ExtrudeGeometry(shape, { depth: DEPTH, bevelEnabled: true, bevelThickness: 2.6, bevelSize: 1.9, bevelOffset: -1.9, bevelSegments: 4, curveSegments: 20 });
            const mesh = new Mesh(toCreasedNormals(raw, 0.55), cream);
            raw.dispose();
            mesh.castShadow = mesh.receiveShadow = true;
            mesh.position.z = 0.5;
            mesh.userData.delay = Math.abs(i - 2) * 0.07;
            this.world.add(mesh);
            return mesh;
        });

        // Burgundy wall, open behind the O
        const wall = new Shape([new Vector2(-2600, -2600), new Vector2(2600, -2600), new Vector2(2600, 2600), new Vector2(-2600, 2600)]);
        wall.holes = [draw(LEAF, new Path())];
        this.wall = new Mesh(new ShapeGeometry(wall, 24), new MeshLambertMaterial({ color: '#590314', polygonOffset: true, polygonOffsetFactor: 2, polygonOffsetUnits: 6 }));
        this.wall.receiveShadow = true;
        this.world.add(this.wall);

        // The film, behind the wall
        const uniforms = { a: { value: null }, b: { value: null }, m: { value: 0 }, light: { value: 1 }, raise: { value: 0 }, corner: { value: 0 } };
        this.screen = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
            uniforms,
            transparent: true,
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: `uniform sampler2D a, b; uniform float m, light, raise, corner; varying vec2 vUv;
                void main(){
                    // Leaf cut: the top right and bottom left corners are round
                    vec2 p = (vUv - .5) * vec2(9., 16.);
                    float r = p.x * p.y > 0. ? corner : .06;
                    vec2 q = abs(p) - vec2(4.5, 8.) + r;
                    float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
                    float inside = corner > 0. ? 1. - smoothstep(-fwidth(d), 0., d) : 1.;
                    vec2 uv = vec2(vUv.x, 1. - vUv.y);
                    uv = (uv - .5) * (1. - 2. * raise) + .5 + vec2(0., raise); // zoom just enough to move the picture up
                    vec3 film = mix(texture2D(a, uv).rgb, texture2D(b, uv).rgb, m);
                    gl_FragColor = vec4(mix(vec3(.026, .0, .003), film, light), inside); // closed leaf: dark burgundy
                    #include <colorspace_fragment>
                }`,
        }));
        this.screen.position.z = FILM_Z;
        scene.add(this.screen);

        // Wide screens: the film's own colours, blurred, all around the picture
        this.halo = new Mesh(new PlaneGeometry(1, 1), new ShaderMaterial({
            uniforms: { a: uniforms.a, amount: { value: 1 } },
            vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
            fragmentShader: `uniform sampler2D a; uniform float amount; varying vec2 vUv;
                void main(){
                    vec2 uv = vec2(vUv.x, 1. - vUv.y) * .8 + .1;
                    vec3 c = vec3(0.);
                    for (int i = 0; i < 8; i++) { float t = float(i) * .7854; c += textureLod(a, uv + vec2(cos(t), sin(t)) * .07, 6.5).rgb; }
                    vec2 p = vUv - .5;
                    vec3 room = mix(vec3(.125, .0012, .009), vec3(.03, .0002, .003), smoothstep(.05, .75, length(p - vec2(.18, .06))));
                    gl_FragColor = vec4(mix(vec3(.026, .0, .003), room + c * .012, amount), 1.); // the burgundy room, tinted by the film
                    #include <colorspace_fragment>
                }`,
        }));
        this.halo.position.z = FILM_Z - 400;
        this.halo.visible = false;
        scene.add(this.halo);

        // Lights
        const pmrem = new PMREMGenerator(this.renderer);
        const room = new RoomEnvironment();
        this.environment = pmrem.fromScene(room, 0.04).texture;
        room.dispose?.();
        pmrem.dispose();
        scene.environment = this.environment;
        scene.environmentIntensity = 0.16;
        scene.add(new AmbientLight('#ffe9dc', 0.35));
        scene.add(new HemisphereLight('#fff1e2', '#7d1129', 0.85));
        this.fill = new DirectionalLight('#ffd9c2', 0.5);
        this.fill.position.set(500, -200, 800);
        scene.add(this.fill);
        this.sun = new SpotLight('#fff0dc', 0, 0, 0.5, 0.9, 0);
        this.sun.map = windowLight();
        this.sun.castShadow = true;
        this.sun.shadow.mapSize.set(2048, 2048);
        this.sun.shadow.radius = 5;
        this.sun.shadow.bias = -0.0006;
        this.sun.shadow.normalBias = 0.6;
        this.sun.shadow.camera.near = 300;
        this.sun.shadow.camera.far = 3200;
        scene.add(this.sun, this.sun.target);
    }

    resize() {
        const { clientWidth: w, clientHeight: h } = this.canvas;
        if (!w || !h) return;
        this.portrait = w / h < 0.9;
        this.aspect = w / h;
        this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.slow > 1 ? 1.25 : 2));
        this.renderer.setSize(w, h, false);
        const { share, lift } = opening(this.portrait);
        const logo = { width: LOGO_WIDTH / share, x: LOGO_WIDTH / 2 - LEAF_CENTER[0], y: LEAF_CENTER[1] - LOGO_HEIGHT / 2, lift };
        this.views = {
            logo,
            // On a phone the camera comes close to the O; on a wide screen the whole name stays in view
            rest: this.portrait ? { width: O_WIDTH / 0.62, x: 0, y: 0, lift: 0.24 } : { ...logo, lift: 0.2 },
        };
    }

    setProgress(progress) { this.progress = clamp(progress); }
    setTilt(x, y) { this.tiltTarget.set(clamp(x, -1, 1), clamp(y, -1, 1)); }
    skipIntro() { this.hurry = true; }

    start() {
        if (this.running) return;
        this.running = true;
        this.time = performance.now();
        this.renderer.setAnimationLoop((now) => this.frame(now));
    }

    stop() {
        this.running = false;
        this.renderer.setAnimationLoop(null);
    }

    frame(now) {
        const dt = Math.min(0.1, (now - this.time) / 1000 || 0.016);
        this.watchSpeed(now - this.time);
        this.time = now;

        // Opening: the drawn logo becomes a relief, the light comes in, then the leaf opens
        if (this.hasFilm) this.intro = this.still ? 9 : this.intro + dt * (this.hurry || this.progress > 0.01 ? 3.5 : 1);
        const relief = easeOut(clamp((this.intro - 0.1) / 1.3));
        const approach = smooth(clamp((this.intro - 0.7) / 1.7));
        const open = easeOut(clamp((this.intro - 1.25) / 1.1));

        this.shown += (this.progress - this.shown) * (this.still ? 1 : 1 - Math.exp(-dt * 11));
        if (Math.abs(this.progress - this.shown) < 0.00002) this.shown = this.progress;
        const dive = clamp(this.shown / DIVE_END);
        const inside = dive > 0.985;

        // Camera
        this.tilt.lerp(this.tiltTarget, 1 - Math.exp(-dt * 4));
        const { logo, rest } = this.views;
        const go = smooth(dive);
        const width = Math.exp(mix(Math.log(logo.width), Math.log(rest.width), approach));
        const near = mix(Math.log(width / this.aspect / 2 / TAN), Math.log(42), go);
        const distance = Math.exp(near);
        const centre = clamp(go * 2.4);
        const x = mix(mix(logo.x, rest.x, approach), 0, smooth(centre));
        const y = mix(mix(logo.y, rest.y, approach), 0, smooth(centre));
        const lift = mix(mix(logo.lift, rest.lift, approach), 0, smooth(clamp(go * 1.5)));
        const sway = this.still ? 0 : relief * (1 - go);
        const drift = now / 1000;
        const dx = (this.tilt.x * 0.11 + Math.sin(drift * 0.55) * 0.035) * distance * sway;
        const dy = (-this.tilt.y * 0.07 + Math.cos(drift * 0.43) * 0.018) * distance * sway;
        const { camera } = this;
        camera.position.set(x + dx, y + dy, distance);
        camera.aspect = this.aspect;
        camera.lookAt(x, y, 0);
        camera.updateProjectionMatrix();
        camera.projectionMatrix.elements[9] = -lift; // the subject sits above the middle, without any distortion
        camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();

        // Letters and light
        this.world.visible = !inside;
        if (!inside) {
            for (const mesh of this.letters) {
                const t = easeOut(clamp((this.intro - 0.1 - mesh.userData.delay) / 1.1));
                mesh.scale.z = Math.max(0.002, t);
            }
            const a = mix(1.15, 0.62, relief) + Math.sin(drift * 0.16) * 0.05;
            const reach = 1500;
            this.sun.position.set(x - Math.cos(a) * reach * 0.78, y + reach * 0.62, Math.sin(a) * reach);
            this.sun.target.position.set(x, y, 0);
            this.sun.angle = this.portrait ? 0.34 : 0.42;
            this.sun.intensity = relief * 4;
            this.fill.intensity = mix(2.1, 0.5, relief);
        }

        this.placeFilm(distance, open, dive, lift);
        this.playFilm(dt, dive);
        this.renderer.render(this.scene, camera);
        if (!this.announced && this.hasFilm) {
            this.announced = true;
            this.onReady?.();
        }
    }

    /** The picture fits the leaf at first, then the screen (or a tall panel on wide screens). */
    placeFilm(distance, open, dive, lift) {
        const behind = distance - FILM_Z;
        const viewH = 2 * TAN * behind, viewW = viewH * this.aspect;
        const leafH = 2 * LEAF_HALF[1] * (behind / distance) * 1.16, leafW = 2 * LEAF_HALF[0] * (behind / distance) * 1.34;
        const throughLeaf = Math.max(leafH, leafW / FILM_RATIO);
        const onScreen = this.portrait ? Math.max(viewH * (1 + Math.abs(lift)), viewW / FILM_RATIO) * 1.004 : viewH * 0.8;
        const height = Math.min(throughLeaf, onScreen);
        this.screen.scale.set(height * FILM_RATIO, height, 1);
        // Wide screens: the panel stands on the right, below the menu
        const aside = this.portrait ? 0 : smooth(clamp((dive - 0.8) / 0.2));
        this.screen.position.x = aside * viewW * 0.2;
        this.screen.position.y = aside * viewH * -0.036;
        if (!this.portrait) this.screen.rotation.set(-this.tilt.y * 0.05 * dive, this.tilt.x * 0.09 * dive - 0.06 * aside, 0);
        this.screen.material.uniforms.light.value = open;

        this.screen.material.uniforms.corner.value = this.portrait ? 0 : 2.1 * smooth(clamp((dive - 0.6) / 0.4));

        this.halo.visible = !this.portrait && dive > 0.4;
        if (this.halo.visible) {
            const far = distance - this.halo.position.z;
            this.halo.scale.set(2 * TAN * far * this.aspect * 1.1, 2 * TAN * far * 1.1, 1);
            this.halo.material.uniforms.amount.value = smooth(clamp((dive - 0.45) / 0.5));
        }
    }

    playFilm(dt, dive) {
        // At rest: a slow swirl, there and back
        this.idle += dt * (1 - dive) * 0.42;
        const swirl = mix(IDLE[0], IDLE[1], 0.5 - 0.5 * Math.cos(this.idle));
        const frame = this.shown < DIVE_END ? mix(swirl, frameAt(this.shown), smooth(clamp(dive / 0.6))) : frameAt(this.shown);
        // When the finger stops, the picture settles on one exact image: always sharp at rest
        const wanted = imageAt(frame);
        const moving = Math.abs(this.progress - this.shown) > 0.00004 || dive < 1;
        this.settle = clamp((this.settle ?? 0) + (moving ? -dt * 8 : dt * 3));
        const [a, b, m] = this.film.at(mix(wanted, Math.round(wanted), smooth(this.settle)));
        const { uniforms } = this.screen.material;
        uniforms.raise.value = this.portrait ? raiseAt(frame) * smooth(dive) : 0;
        uniforms.a.value = a;
        uniforms.b.value = b;
        uniforms.m.value = m;
    }

    /** Modest phones: a slightly softer picture rather than a jerky one. */
    watchSpeed(ms) {
        if (this.slow > 1 || !this.announced || ms > 200) return;
        this.average = mix(this.average ?? 16, ms, 0.04);
        this.samples = (this.samples || 0) + 1;
        if (this.samples > 70 && this.average > 27) {
            this.slow = 2;
            this.sun.shadow.mapSize.set(1024, 1024);
            this.sun.shadow.map?.dispose();
            this.sun.shadow.map = null;
            this.resize();
        }
    }

    dispose() {
        this.stop();
        this.film.dispose();
        this.scene.traverse((o) => { o.geometry?.dispose(); o.material?.dispose?.(); });
        this.sun.map.dispose();
        this.sun.shadow.map?.dispose();
        this.environment.dispose();
        this.renderer.dispose();
    }
}

