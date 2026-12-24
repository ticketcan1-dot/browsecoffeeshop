import { itemRoutes } from '@/lib/crud';
import Table from '@/models/Table';

export const { DELETE } = itemRoutes(Table, { fields: [] });
