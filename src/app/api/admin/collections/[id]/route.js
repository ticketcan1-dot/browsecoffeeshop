import { itemRoutes } from '@/lib/crud';
import Collection from '@/models/Collection';
import Dish from '@/models/Dish';

export const { PATCH, DELETE } = itemRoutes(Collection, {
    fields: ['name', 'description', 'image', 'isActive', 'position'],
    // Its products stay on the menu, without a collection
    onDelete: (doc) => Dish.updateMany({ restaurant: doc.restaurant, collection: doc._id }, { $set: { collection: null } }),
});
