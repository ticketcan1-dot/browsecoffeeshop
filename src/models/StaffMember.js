import mongoose from 'mongoose';

// A waiter: can scan carts and follow orders, nothing else.
const StaffMemberSchema = new mongoose.Schema({
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true, index: true },
    name: { type: String, required: [true, 'Indiquez un prénom.'], trim: true, maxlength: 40 },
    isActive: { type: Boolean, default: true },
    // One-time access code (hashed), used to connect a phone
    accessHash: { type: String, select: false },
    accessExpiresAt: Date,
    // Increased to disconnect every phone of this waiter
    sessionVersion: { type: Number, default: 1 },
    lastSeenAt: Date,
}, { timestamps: true });

StaffMemberSchema.index({ accessHash: 1 }, { sparse: true });

export default mongoose.models.StaffMember || mongoose.model('StaffMember', StaffMemberSchema);
