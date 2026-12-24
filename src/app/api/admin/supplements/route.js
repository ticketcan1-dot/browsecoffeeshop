import { listRoutes } from '@/lib/crud';
import Supplement from '@/models/Supplement';

export const { GET, POST } = listRoutes(Supplement, { fields: ['name', 'price', 'image', 'isActive'], order: (a, b) => a.name.localeCompare(b.name, 'fr') });
