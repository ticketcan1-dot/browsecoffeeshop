import bcrypt from 'bcryptjs';
import { handler, ok, requireSuperAdmin, siteRestaurant, HttpError } from '@/lib/api';
import { SITE_SLUG } from '@/lib/site';
import Restaurant from '@/models/Restaurant';
import User from '@/models/User';

// First opening: the super-admin creates the café and its manager in the shared database.
export const POST = handler(async (request) => {
    await requireSuperAdmin();
    if (await siteRestaurant()) throw new HttpError(409, 'Ce café existe déjà dans la base.');
    const body = await request.json();
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const name = String(body.name || '').trim();
    if (!name || !/^\S+@\S+\.\S+$/.test(email)) throw new HttpError(400, 'Indiquez le nom et l’e-mail du gérant.');
    if (password.length < 8) throw new HttpError(400, 'Le mot de passe doit contenir au moins 8 caractères.');
    if (await User.exists({ email })) throw new HttpError(409, 'Cet e-mail est déjà utilisé.');

    const now = new Date();
    const restaurant = await Restaurant.create({
        name: String(body.cafe || 'BROWSE').trim() || 'BROWSE', slug: SITE_SLUG, cuisine: 'Coffee & Brunch', currency: 'DH',
        status: 'approved', reviewedAt: now, plan: 'premium',
        paidUntil: new Date(now.getFullYear() + 1, now.getMonth(), now.getDate()),
    });
    try {
        const user = await User.create({ name, email, passwordHash: await bcrypt.hash(password, 12), role: 'manager', status: 'approved', restaurant: restaurant._id });
        restaurant.owner = user._id;
        await restaurant.save();
    } catch (error) {
        await Restaurant.deleteOne({ _id: restaurant._id });
        throw error;
    }
    return ok({ name: restaurant.name }, 201);
});
