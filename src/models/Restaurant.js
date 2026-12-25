import mongoose from 'mongoose';

// Same document as in the "restaurant" project. The fields under "Site BROWSE" are extra:
// the other project simply ignores them.
const RestaurantSchema = new mongoose.Schema({
    name: { type: String, required: true, trim: true, maxlength: 80 },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    description: { type: String, maxlength: 600 },
    cuisine: { type: String, maxlength: 60 },
    address: String,
    city: String,
    phone: String,
    logo: String,
    coverImage: String,
    currency: { type: String, default: 'DH' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    status: { type: String, enum: ['pending', 'approved', 'rejected', 'suspended'], default: 'pending' },
    reviewNote: String,
    reviewedAt: Date,
    acceptsOrders: { type: Boolean, default: true },
    plan: { type: String, enum: ['essentiel', 'pro', 'premium'], default: 'pro' },
    trialEndsAt: Date,
    paidUntil: Date,
    restrictions: {
        readOnly: { type: Boolean, default: false },
        ordersDisabled: { type: Boolean, default: false },
        threeDDisabled: { type: Boolean, default: false },
        maxDishes: { type: Number, default: null },
        note: String,
    },
    accessSentAt: Date,

    // Site BROWSE
    openingHours: { type: String, maxlength: 400 },
    instagram: { type: String, maxlength: 60 },
    // Product shown on each scene of the home film: { matcha: <dish id>, ... }
    filmDishes: { type: Map, of: mongoose.Schema.Types.ObjectId },
    // The administrator has no account in the base: their access card is kept here
    adminBadgeVersion: { type: Number, default: 0 },
    adminBadgeActive: { type: Boolean, default: false },
}, { timestamps: true });

export default mongoose.models.Restaurant || mongoose.model('Restaurant', RestaurantSchema);
