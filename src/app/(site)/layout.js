import { getMenu } from '@/lib/menu';
import Site from '@/components/site/Site';
import Closed from '@/components/site/Closed';

// The pages are ready in advance and kept close to the customers. They are made again when the admin saves something
export const revalidate = 30;

export default async function SiteLayout({ children }) {
    const menu = await getMenu();
    if (!menu.available) return <Closed reason={menu.reason} />;
    return <Site menu={menu}>{children}</Site>;
}
