import mongoose from 'mongoose';

const CollectionSchema = new mongoose.Schema({
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
    name: {
        type: String,
        required: [true, 'Donnez un nom à cette collection.'],
        trim: true,
        maxlength: [60, 'Le nom ne peut pas dépasser 60 caractères.'],
    },
    description: String,
    image: String,
    isActive: { type: Boolean, default: true },
    position: { type: Number, default: 0 }, // site BROWSE: order on the menu
}, { timestamps: true });

CollectionSchema.index({ restaurant: 1, name: 1 }, { unique: true });

export default mongoose.models.Collection || mongoose.model('Collection', CollectionSchema);
