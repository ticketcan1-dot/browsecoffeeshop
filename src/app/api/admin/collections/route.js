import { byPosition } from '@/lib/by-position';
import { listRoutes } from '@/lib/crud';
import Collection from '@/models/Collection';

export const { GET, POST } = listRoutes(Collection, {
    fields: ['name', 'description', 'image', 'isActive', 'position'],
    order: byPosition,
});
