import { itemRoutes } from '@/lib/crud';
import Dish from '@/models/Dish';
import Supplement from '@/models/Supplement';

export const { PATCH, DELETE } = itemRoutes(Supplement, {
    fields: ['name', 'price', 'image', 'isActive'],
    onDelete: (doc) => Dish.updateMany({ restaurant: doc.restaurant, supplements: doc._id }, { $pull: { supplements: doc._id } }),
});
