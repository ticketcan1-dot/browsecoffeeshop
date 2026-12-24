'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useSite } from './Site';

/** A normal link; a simple tap plays the page transition. */
export default function NavLink({ href, onClick, ...props }) {
    const { go } = useSite();
    const pathname = usePathname();
    return (
        <Link
            href={href}
            onClick={(event) => {
                onClick?.(event);
                const plain = event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
                if (event.defaultPrevented || !plain || href.split(/[?#]/)[0] === pathname) return;
                event.preventDefault();
                go(href);
            }}
            {...props}
        />
    );
}
