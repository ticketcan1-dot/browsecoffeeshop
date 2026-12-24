import sharp from 'sharp';
import { getBucket, saveFile } from '@/lib/gridfs';
import { LEAF, LETTERS, LOGO_HEIGHT, LOGO_WIDTH } from '@/content/logo';

const art = `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="1350" viewBox="0 0 1080 1350">
<defs><radialGradient id="g" cx="50%" cy="38%" r="75%"><stop offset="0" stop-color="#741026"/><stop offset="1" stop-color="#3B010D"/></radialGradient></defs>
<rect width="1080" height="1350" fill="url(#g)"/>
<g transform="translate(540 600) scale(4.6) translate(-314 -81.4)"><path d="${LEAF}" fill="#E6D6BD" opacity=".12"/></g>
<g transform="translate(540 1180) scale(.42) translate(${-LOGO_WIDTH / 2} ${-LOGO_HEIGHT / 2})" fill="#E6D6BD" fill-rule="evenodd">${LETTERS.map((l) => `<path d="${l.outer}${l.holes.join('')}"/>`).join('')}</g>
</svg>`;

/** Photo used until the real one is ready. Stored once, so the "restaurant" project shows it too. */
export async function placeholderPhoto(restaurantId) {
    const kind = `browse-placeholder:${restaurantId}`;
    const [found] = await (await getBucket()).find({ 'metadata.kind': kind }).limit(1).toArray();
    if (found) return `/api/media/${found._id}`;
    const data = await sharp(Buffer.from(art)).webp({ quality: 90 }).toBuffer();
    return `/api/media/${await saveFile({ filename: 'photo-a-venir.webp', contentType: 'image/webp', data, metadata: { kind } })}`;
}
