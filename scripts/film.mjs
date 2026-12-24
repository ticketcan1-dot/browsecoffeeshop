// Turns a vertical video into the images of the home film (needs ffmpeg).
//   npm run film -- ma-video.mp4            replaces public/film and the lists of src/content/film.js
//   npm run film -- ma-video.mp4 --essai    writes nothing in the site, only a check
// Then, for a smoother film: python3 scripts/motion.py
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';

const args = process.argv.slice(2);
const dry = args.includes('--essai');
const video = args.find((a) => !a.startsWith('--'));
if (!video) {
    console.error('Donnez la vidéo : npm run film -- ma-video.mp4');
    process.exit(1);
}

const IMAGES = 144; // 6 to 7 MB in total: fluid on a phone, light on 4G
const [WIDTH, HEIGHT] = [810, 1440];
const site = new URL('..', import.meta.url).pathname;
const probe = execFileSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-count_packets', '-show_entries', 'stream=nb_read_packets,r_frame_rate', '-of', 'json', video]);
const { nb_read_packets: total, r_frame_rate: rate } = JSON.parse(probe).streams[0];
const [a, b] = rate.split('/').map(Number);
const fps = a / (b || 1);
const step = Math.max(1, Math.round(total / IMAGES));

const work = mkdtempSync(join(tmpdir(), 'film-'));
const out = dry ? work : join(site, 'public/film');
try {
    execFileSync('ffmpeg', ['-v', 'error', '-i', video, '-vf', `select=not(mod(n\\,${step}))`, '-fps_mode', 'vfr', '-q:v', '1', join(work, '%04d.jpg')]);
    const images = readdirSync(work).filter((f) => f.endsWith('.jpg')).sort();
    // The old images go, and what was measured on them: the glass of the beginning and the movement
    if (!dry) readdirSync(out).filter((f) => /\.(webp|bin)$/.test(f)).forEach((f) => rmSync(join(out, f)));
    let weight = 0;
    await Promise.all(Array.from({ length: 4 }, async (_, lane) => {
        for (let i = lane; i < images.length; i += 4) {
            const file = join(out, `${String(i).padStart(3, '0')}.webp`);
            await sharp(join(work, images[i])).resize(WIDTH, HEIGHT, { fit: 'cover', withoutEnlargement: true }).webp({ quality: 78, effort: 5 }).toFile(file);
            weight += statSync(file).size;
        }
    }));
    const frames = images.map((_, i) => i * step);
    if (!dry) {
        const path = join(site, 'src/content/film.js');
        const hash = createHash('sha1');
        images.forEach((_, i) => hash.update(readFileSync(join(out, `${String(i).padStart(3, '0')}.webp`))));
        writeFileSync(path, readFileSync(path, 'utf8')
            .replace(/export const FRAMES = \[[^\]]*\];/, `export const FRAMES = [${frames.join(', ')}];`)
            .replace(/export const GLASS = \[[^;]*\];/, 'export const GLASS = [];')
            .replace(/export const VERSION = '[^']*';/, `export const VERSION = '${hash.digest('hex').slice(0, 8)}';`));
    }
    console.log(`${images.length} images, ${(weight / 1e6).toFixed(1)} Mo, ${fps.toFixed(2)} images par seconde dans la vidéo.`);
    console.log(`Reste à régler dans src/content/film.js : les scènes, et leur rythme dans src/components/home/hero/timeline.js. Numéro = secondes × ${fps.toFixed(2)} (de 0 à ${frames.at(-1)}).`);
} finally {
    rmSync(work, { recursive: true, force: true });
}
