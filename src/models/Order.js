import mongoose from 'mongoose';

const OrderSchema = new mongoose.Schema({
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
    items: [
        {
            dish: { type: mongoose.Schema.Types.ObjectId, ref: 'Dish', required: true },
            name: String,
            quantity: { type: Number, required: true, min: [1, 'La quantité doit être au moins 1.'] },
            size: { name: String, price: Number },
            supplements: [{ name: String, price: Number }],
            price: Number, // line total
        },
    ],
    totalAmount: { type: Number, required: true },
    status: {
        type: String,
        enum: ['pending', 'confirmed', 'preparing', 'out-for-delivery', 'delivered', 'cancelled'],
        default: 'pending',
    },
    customerInfo: { name: String, address: String, phone: String, email: String },
    tableNumber: { type: String, default: null },

    // Site BROWSE
    code: String, // the short code the customer showed
    servedBy: String,
    staff: { type: mongoose.Schema.Types.ObjectId, ref: 'StaffMember' }, // the waiter who validated it, none for a manager
    note: { type: String, maxlength: 200 },
}, { timestamps: true });

export default mongoose.models.Order || mongoose.model('Order', OrderSchema);
