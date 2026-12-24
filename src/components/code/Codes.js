import { useMemo } from 'react';
import qrcode from 'qrcode-generator';
import { LEAF } from '@/content/logo';
import { code128 } from '@/lib/code128';

/** QR code in the brand's shapes: joined dots, leaf-cut corners marks and the leaf in the middle. */
export function QrCode({ text, className, title = 'QR code de la commande' }) {
    const { n, path } = useMemo(() => {
        const qr = qrcode(0, 'Q');
        qr.addData(text);
        qr.make();
        const size = qr.getModuleCount();
        const middle = (size - 1) / 2;
        const finder = (r, c) => (r < 7 && (c < 7 || c >= size - 7)) || (r >= size - 7 && c < 7);
        const hidden = (r, c) => Math.abs(r - middle) <= 3.5 && Math.abs(c - middle) <= 2.6;
        const dark = (r, c) => r >= 0 && c >= 0 && r < size && c < size && qr.isDark(r, c) && !finder(r, c) && !hidden(r, c);
        let d = '';
        for (let r = 0; r < size; r++) {
            for (let c = 0; c < size; c++) {
                if (!dark(r, c)) continue;
                // A corner is round only when nothing touches it
                const t = dark(r - 1, c), b = dark(r + 1, c), l = dark(r, c - 1), k = dark(r, c + 1), q = 0.42;
                const [tl, tr, br, bl] = [t || l ? 0 : q, t || k ? 0 : q, b || k ? 0 : q, b || l ? 0 : q];
                d += `M${c + tl} ${r}H${c + 1 - tr}${tr ? `q${tr} 0 ${tr} ${tr}` : ''}V${r + 1 - br}${br ? `q0 ${br} ${-br} ${br}` : ''}H${c + bl}${bl ? `q${-bl} 0 ${-bl} ${-bl}` : ''}V${r + tl}${tl ? `q0 ${-tl} ${tl} ${-tl}` : ''}Z`;
            }
        }
        return { n: size, path: d };
    }, [text]);

    // Corner marks: round at the outside corner of the code, almost square elsewhere
    const mark = (x, y, w, big, small, [a, b, c, d]) => {
        const [tl, tr, br, bl] = [a, b, c, d].map((round) => (round ? big : small));
        return `M${x + tl} ${y}H${x + w - tr}a${tr} ${tr} 0 0 1 ${tr} ${tr}V${y + w - br}a${br} ${br} 0 0 1 ${-br} ${br}H${x + bl}a${bl} ${bl} 0 0 1 ${-bl} ${-bl}V${y + tl}a${tl} ${tl} 0 0 1 ${tl} ${-tl}Z`;
    };
    const corners = [[0, 0, [0, 1, 0, 1]], [n - 7, 0, [1, 0, 1, 0]], [0, n - 7, [1, 0, 1, 0]]];
    const m = n / 2;

    return (
        <svg className={className} viewBox={`-2 -2 ${n + 4} ${n + 4}`} role="img" aria-label={title} shapeRendering="geometricPrecision" fill="currentColor">
            <path d={path} />
            {corners.map(([x, y, c]) => (
                <g key={`${x}-${y}`} fillRule="evenodd">
                    <path d={mark(x, y, 7, 2.1, 0.5, c) + mark(x + 1, y + 1, 5, 1.4, 0.25, c)} />
                    <path d={mark(x + 2, y + 2, 3, 1.1, 0.25, c)} />
                </g>
            ))}
            <g transform={`translate(${m} ${m}) scale(.0585) translate(-313.9 -81.45)`}><path d={LEAF} /></g>
        </svg>
    );
}

export function Barcode({ text, className }) {
    const { bars, width } = useMemo(() => code128(text), [text]);
    return (
        <svg className={className} viewBox={`0 0 ${width} 10`} preserveAspectRatio="none" shapeRendering="crispEdges" fill="currentColor" role="img" aria-label={`Code-barres ${text}`}>
            {bars.map((b) => <rect key={b.x} x={b.x} width={b.width} height="10" />)}
        </svg>
    );
}
