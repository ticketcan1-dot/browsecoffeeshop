'use client';
import { api } from '@/lib/client';

const SIDE = 2000;
const LIMIT = 3.8e6; // hosting platforms refuse bigger requests

const encode = (canvas, type, quality) => new Promise((resolve) => canvas.toBlob(resolve, type, quality));

/** Phone photos and generated images can weigh 20 MB: they are reduced here, before the upload. */
async function reduce(file) {
    const image = await createImageBitmap(file, { imageOrientation: 'from-image' }).catch(() => null);
    if (!image) throw new Error('Ce fichier n’est pas une photo lisible (JPG, PNG ou WebP).');
    const ratio = Math.min(1, SIDE / Math.max(image.width, image.height));
    if (ratio === 1 && file.size < LIMIT) return file;
    const canvas = document.createElement('canvas');
    canvas.width = Math.round(image.width * ratio);
    canvas.height = Math.round(image.height * ratio);
    const context = canvas.getContext('2d');
    context.imageSmoothingQuality = 'high';
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    image.close();
    for (const quality of [0.93, 0.85, 0.75]) {
        let blob = await encode(canvas, 'image/webp', quality);
        if (blob?.type !== 'image/webp') blob = await encode(canvas, 'image/jpeg', quality); // Safari
        if (blob && blob.size < LIMIT) return new File([blob], file.name, { type: blob.type });
    }
    throw new Error('Cette photo est trop lourde.');
}

export async function uploadPhoto(file) {
    const body = new FormData();
    body.append('file', await reduce(file));
    return (await api('/api/upload', { method: 'POST', body })).url;
}
