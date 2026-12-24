import mongoose from 'mongoose';

// Same document as in the "restaurant" project, without its 3D part: `model3d` is not declared
// here, so this site never reads it and never overwrites it.
const DishSchema = new mongoose.Schema({
    restaurant: { type: mongoose.Schema.Types.ObjectId, ref: 'Restaurant', index: true },
    name: {
        type: String,
        required: [true, 'Donnez un nom à ce produit.'],
        maxlength: [60, 'Le nom ne peut pas dépasser 60 caractères.'],
    },
    description: { type: String, required: [true, 'Ajoutez une courte description.'] },
    price: { type: Number, required: [true, 'Indiquez un prix.'], min: 0 },
    image: { type: String, required: [true, 'Ajoutez une photo.'] },
    images: [String],
    collection: { type: mongoose.Schema.Types.ObjectId, ref: 'Collection' },
    sizes: [{ name: String, price: Number }], // the price of a size is added to the base price
    supplements: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Supplement' }],
    prepTime: { type: Number, min: 0 }, // minutes
    ingredients: [{ _id: false, name: String, quantity: String }],
    allergens: [String],
    tags: [String],
    calories: Number,
    isActive: { type: Boolean, default: true },
    position: { type: Number, default: 0 }, // site BROWSE: order inside the collection
}, { timestamps: true, suppressReservedKeysWarning: true });

export default mongoose.models.Dish || mongoose.model('Dish', DishSchema);
