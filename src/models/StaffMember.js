import mongoose from 'mongoose';

// A waiter: can scan carts and follow orders, nothing else.
const StaffMemberSchema = new mongoose.Schema({
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name: { type: String, required: [true, 'Indiquez un prénom.'], trim: true, maxlength: 40 },
    isActive: { type: Boolean, default: true },
    // Raised to change their code and their QR code, which are calculated from it (lib/badges.js)
    accessVersion: { type: Number, default: 0 },
    // Wrong codes in a row, and until when typing a code is refused
    tries: { type: Number, default: 0 },
    lockedUntil: Date,
    // Increased to disconnect every phone of this waiter
    sessionVersion: { type: Number, default: 1 },
    lastSeenAt: Date,
}, { timestamps: true });

export default mongoose.models.StaffMember || mongoose.model('StaffMember', StaffMemberSchema);
