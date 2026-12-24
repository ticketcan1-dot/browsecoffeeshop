// One-time step of the build. The menu in the database still shows the example photos: each product and each
// collection that uses one of them gets the café's own photo of the same product. A photo chosen in the admin is
// never touched, and the old files stay in the database. Without a database, or if it does not answer, the build goes on.
import { readFile } from 'node:fs/promises';
import mongoose from 'mongoose';

// Example photo in the database -> the café's photo in public/demo
const PHOTOS = {
    '6b2d618f141bb7a8ba78d893': 'matcha-glace',
    '6b2d6190141bb7a8ba78d895': 'matcha-gobelet',
    '6b2d6190141bb7a8ba78d897': 'latte-brulee',
    '6b2d6190141bb7a8ba78d899': 'latte-mousse',
    '6b2d6191141bb7a8ba78d89b': 'avocado-toast',
    '6b2d6191141bb7a8ba78d89d': 'pancakes-miel',
    '6b2d6191141bb7a8ba78d89f': 'pancakes-fruits',
    '6b2d6191141bb7a8ba78d8a1': 'brookie',
    '6b2d6192141bb7a8ba78d8a3': 'matcha-togo',
};

async function replacePhotos() {
    await mongoose.connect(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 8000 });
    const { db } = mongoose.connection;
    const slug = (process.env.RESTAURANT_SLUG || 'browse').trim().toLowerCase();
    const cafe = await db.collection('restaurants').findOne({ slug }, { projection: { _id: 1 } });
    if (!cafe) return 0;

    const bucket = new mongoose.mongo.GridFSBucket(db, { bucketName: 'files' });
    const menu = [db.collection('dishes'), db.collection('collections')];
    let changed = 0;
    for (const [old, name] of Object.entries(PHOTOS)) {
        const using = { restaurant: cafe._id, image: `/api/media/${old}` };
        const found = await Promise.all(menu.map((c) => c.countDocuments(using)));
        if (!found.some(Boolean)) continue;

        const data = await readFile(new URL(`../public/demo/${name}.webp`, import.meta.url));
        const example = await bucket.find({ _id: new mongoose.Types.ObjectId(old) }).next();
        const upload = bucket.openUploadStream(`${name}.webp`, { metadata: { ...example?.metadata, contentType: 'image/webp' } });
        await new Promise((resolve, reject) => { upload.on('finish', resolve).on('error', reject).end(data); });
        for (const c of menu) {
            const { modifiedCount } = await c.updateMany(using, { $set: { image: `/api/media/${upload.id}`, updatedAt: new Date() } });
            changed += modifiedCount;
        }
    }
    return changed;
}

if (process.env.MONGODB_URI) {
    try {
        console.log(`Photos de la carte : ${await replacePhotos()} remplacée(s).`);
    } catch (error) {
        console.warn(`Photos de la carte : la base ne répond pas (${error.name}), rien d’autre ne change.`);
    } finally {
        await mongoose.disconnect();
    }
}
