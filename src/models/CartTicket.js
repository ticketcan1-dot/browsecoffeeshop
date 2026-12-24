import mongoose from 'mongoose';

// The customer's cart, as shown by their code. Only references are stored: names and prices
// always come from the menu. Removed by MongoDB once `expiresAt` is reached.
const CartTicketSchema = new mongoose.Schema({
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', required: true },
    code: { type: String, required: true },
    secret: { type: String, required: true, select: false }, // proves the phone owns this cart
    items: [
        {
            _id: false,
            dish: { type: mongoose.Schema.Types.ObjectId, ref: 'Dish', required: true },
            quantity: { type: Number, required: true, min: 1, max: 50 },
            size: String,
            supplements: [mongoose.Schema.Types.ObjectId],
        },
    ],
    tableNumber: { type: String, default: null }, // from the table's own QR code, when there is one
    version: { type: Number, default: 1 },
    status: { type: String, enum: ['open', 'ordered'], default: 'open' },
    order: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
    validatedBy: String,
    origin: String, // keyed hash of the network address, to limit abuse
    expiresAt: { type: Date, required: true },
}, { timestamps: true });

CartTicketSchema.index({ restaurant: 1, code: 1 }, { unique: true });
CartTicketSchema.index({ origin: 1, createdAt: -1 });
CartTicketSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });

export default mongoose.models.CartTicket || mongoose.model('CartTicket', CartTicketSchema);
