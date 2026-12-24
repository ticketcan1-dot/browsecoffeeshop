import { getMenu } from '@/lib/menu';
import Site from '@/components/site/Site';
import Closed from '@/components/site/Closed';

export const dynamic = 'force-dynamic'; // the menu itself is cached (see lib/menu.js)

export default async function SiteLayout({ children }) {
    const menu = await getMenu();
    if (!menu.available) return <Closed reason={menu.reason} />;
    return <Site menu={menu}>{children}</Site>;
}
