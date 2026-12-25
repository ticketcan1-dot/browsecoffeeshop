import mongoose from 'mongoose';
import dbConnect from '@/lib/db';
import { SITE_SLUG } from '@/lib/site';
import { sameSecret } from '@/lib/codes';
import { readBadge } from '@/lib/code-text';
import { managerBadge, staffBadge, staffPin } from '@/lib/badges';
import Restaurant from '@/models/Restaurant';
import StaffMember from '@/models/StaffMember';
import User from '@/models/User';

const FREE_TRIES = 5;
const MINUTE = 60 * 1000;

const staffUser = (member) => ({ id: member._id.toString(), name: member.name, role: 'staff', sessionVersion: member.sessionVersion });
const cafe = async () => {
    await dbConnect();
    return Restaurant.findOne({ slug: SITE_SLUG });
};
const arrived = (member) => StaffMember.updateOne({ _id: member._id }, { $set: { lastSeenAt: new Date(), tries: 0 }, $unset: { lockedUntil: 1 } });

/** A waiter chose their name and typed their six digits. Returns the user, or the name of the problem. */
export async function withPin(id, typed) {
    const pin = String(typed || '').replace(/\D/g, '');
    const restaurant = await cafe();
    if (!restaurant || !mongoose.isValidObjectId(id) || pin.length !== 6) return 'access';

    // The try is counted before the code is compared, in one step: many tries at once cannot slip through.
    // From the fifth one the name is locked for 5 minutes, then 10, 20… up to one hour.
    const now = new Date();
    const member = await StaffMember.findOneAndUpdate(
        { _id: id, restaurant: restaurant._id, isActive: true, $or: [{ lockedUntil: null }, { lockedUntil: { $lte: now } }] },
        [
            { $set: { tries: { $add: [{ $ifNull: ['$tries', 0] }, 1] } } },
            { $set: { lockedUntil: { $cond: [{ $gte: ['$tries', FREE_TRIES] }, { $add: [now, { $multiply: [5 * MINUTE, { $min: [12, { $pow: [2, { $min: [10, { $subtract: ['$tries', FREE_TRIES] }] }] }] }] }] }, null] } } },
        ],
        { returnDocument: 'after', updatePipeline: true },
    );
    if (!member) return await StaffMember.exists({ _id: id, restaurant: restaurant._id, isActive: true }) ? 'locked' : 'access';
    if (!sameSecret(pin, staffPin(member))) return member.lockedUntil ? 'locked' : 'access';
    await arrived(member);
    return staffUser(member);
}

/** The code of a card (QR code or barcode). A manager's card opens both spaces, a waiter's card only theirs. */
export async function withBadge(text, space) {
    const code = readBadge(text);
    const restaurant = await cafe();
    if (!restaurant || !code) return 'access';

    if (restaurant.adminBadgeActive && sameSecret(code, managerBadge('superadmin', restaurant.adminBadgeVersion))) {
        return { id: 'superadmin', name: 'Administrateur', role: 'superadmin', badge: restaurant.adminBadgeVersion };
    }
    for (const user of await User.find({ restaurant: restaurant._id, badgeActive: true })) {
        if (!sameSecret(code, managerBadge(user._id.toString(), user.badgeVersion))) continue;
        if (user.status !== 'approved') return user.status;
        return { id: user._id.toString(), name: user.name, email: user.email, role: user.role, badge: user.badgeVersion };
    }
    for (const member of await StaffMember.find({ restaurant: restaurant._id, isActive: true })) {
        if (!sameSecret(code, staffBadge(member))) continue;
        if (space === 'manager') return 'staff';
        await arrived(member);
        return staffUser(member);
    }
    return 'access';
}
