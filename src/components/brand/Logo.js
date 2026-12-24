import { LEAF, LETTERS, LOGO_HEIGHT, LOGO_WIDTH } from '@/content/logo';

/** The BROWSE wordmark. `className` gives its size, `color` its colour; children are drawn behind the letters. */
export default function Logo({ className, title = 'BROWSE', children, ...props }) {
    return (
        <svg className={className} viewBox={`0 0 ${LOGO_WIDTH} ${LOGO_HEIGHT}`} fill="currentColor" fillRule="evenodd" role={title ? 'img' : undefined} aria-label={title || undefined} aria-hidden={title ? undefined : true} {...props}>
            {children}
            {LETTERS.map((l, i) => <path key={i} d={l.outer + l.holes.join('')} />)}
        </svg>
    );
}

/** The O alone: used as a small sign (home button, loader). */
export function LetterO({ className }) {
    const { outer, holes } = LETTERS[2];
    return (
        <svg className={className} viewBox="237 -1 154 164" fill="currentColor" fillRule="evenodd" aria-hidden="true">
            <path d={outer + holes.join('')} />
        </svg>
    );
}

/** The opening of the O. */
export function Leaf({ className, ...props }) {
    return (
        <svg className={className} viewBox="274 26 80 111" fill="currentColor" aria-hidden="true" {...props}>
            <path d={LEAF} />
        </svg>
    );
}
