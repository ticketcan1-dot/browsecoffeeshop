'use client';
import { useState } from 'react';
import styles from './Bars.module.css';

const compact = new Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 });

/** Round steps for the scale: 0, 500, 1 000… */
function scale(max) {
    if (!(max > 0)) return { top: 1, ticks: [0] };
    const rough = max / 4, power = 10 ** Math.floor(Math.log10(rough));
    const step = [1, 2, 2.5, 5, 10].map((n) => n * power).find((s) => s >= rough);
    const count = Math.ceil(max / step);
    return { top: step * count, ticks: Array.from({ length: count + 1 }, (_, i) => i * step) };
}

/**
 * Amounts over time, one column each: { key, value, axis (short label), letter (shorter, for phones), title, detail, off }.
 * The figures appear under a mouse, a finger or the keyboard. `onPick` makes the columns buttons.
 */
export default function Bars({ items, label, format, selected, onPick }) {
    const [over, setOver] = useState(null);
    const { top, ticks } = scale(Math.max(...items.map((i) => i.value)));
    const shown = items.findIndex((i) => i.key === over);
    const item = items[shown];
    return (
        <div className={styles.chart} role="group" aria-label={label} onPointerLeave={() => setOver(null)}>
            <div className={styles.plot}>
                {ticks.map((t) => <span key={t} className={styles.tick} style={{ bottom: `${(t / top) * 100}%` }}><i>{compact.format(t)}</i></span>)}
                <div className={styles.columns}>
                    {items.map((i) => (
                        <button
                            key={i.key} type="button" disabled={i.off} aria-label={`${i.title} : ${format(i.value)}, ${i.detail}`}
                            aria-pressed={onPick ? i.key === selected : undefined} data-quiet={(onPick && i.key !== selected) || undefined} data-over={i.key === over || undefined}
                            onPointerEnter={() => setOver(i.key)} onFocus={() => setOver(i.key)} onBlur={() => setOver(null)} onClick={() => (onPick ? onPick(i.key) : setOver(i.key))}
                        ><span style={{ height: i.value > 0 ? `max(3px, ${(i.value / top) * 100}%)` : 0 }} /></button>
                    ))}
                </div>
                {item && (
                    <p className={styles.tip} aria-hidden="true" style={{ '--at': (shown + 0.5) / items.length, bottom: `calc(${(item.value / top) * 100}% + 10px)` }}>
                        <strong>{format(item.value)}</strong><span>{item.title}</span><span>{item.detail}</span>
                    </p>
                )}
            </div>
            <div className={styles.axis} aria-hidden="true">{items.map((i) => <span key={i.key} data-now={(onPick && i.key === selected) || undefined}>{i.letter ? <><b>{i.axis}</b><i>{i.letter}</i></> : i.axis}</span>)}</div>
        </div>
    );
}
