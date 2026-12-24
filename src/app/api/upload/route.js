import sharp from 'sharp';
import { handler, ok, requireManager, HttpError } from '@/lib/api';
import { saveFile } from '@/lib/gridfs';

const MAX = 4 * 1024 * 1024; // the browser already reduces photos before sending them

// Photos are stored in the same place as the "restaurant" project's: both sites can show them.
export const POST = handler(async (request) => {
    const { user } = await requireManager({ write: true });
    const file = (await request.formData()).get('file');
    if (!file || typeof file === 'string') throw new HttpError(400, 'Aucune photo reçue.');
    if (file.size > MAX) throw new HttpError(413, 'Photo trop lourde.');

    let data;
    try {
        data = await sharp(Buffer.from(await file.arrayBuffer()), { limitInputPixels: 50e6 })
            .rotate()
            .resize(2000, 2000, { fit: 'inside', withoutEnlargement: true })
            .webp({ quality: 88 })
            .toBuffer();
    } catch {
        throw new HttpError(415, 'Ce fichier n’est pas une photo lisible (JPG, PNG ou WebP).');
    }
    const name = String(file.name || 'photo').replace(/\.[^.]*$/, '').slice(0, 80);
    const id = await saveFile({ filename: `${name}.webp`, contentType: 'image/webp', data, metadata: { owner: user.id } });
    return ok({ url: `/api/media/${id}` }, 201);
});
