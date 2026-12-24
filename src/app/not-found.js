import Link from 'next/link';
import Closed from '@/components/site/Closed';

export const metadata = { title: 'Page introuvable' };

export default function NotFound() {
    return <Closed reason="Cette page n’existe pas."><Link href="/carte" className="btn btn--creme">Voir la carte</Link></Closed>;
}
