'use client';
import { useId, useState } from 'react';
import { ImagePlus, X } from 'lucide-react';
import { uploadPhoto } from '@/lib/photo';
import { Leaf } from '@/components/brand/Logo';
import Photo from '@/components/Photo';
import { useAdmin } from './Shell';
import styles from './Photos.module.css';

/** One or several photos: choose, take or drop them. The first one is the main photo. */
export default function Photos({ value, onChange, max = 6, onBusy }) {
    const { notify } = useAdmin();
    const [sending, setSending] = useState([]);
    const [over, setOver] = useState(false);
    const input = useId();
    const room = max - value.length - sending.length;

    const add = async (files) => {
        const chosen = [...files].filter((f) => f.type.startsWith('image/')).slice(0, max === 1 ? 1 : room);
        if (!chosen.length) return;
        const previews = chosen.map((file) => ({ file, url: URL.createObjectURL(file) }));
        setSending((s) => [...s, ...previews]);
        onBusy?.(true);
        for (const p of previews) {
            try {
                const url = await uploadPhoto(p.file);
                onChange((list) => (max === 1 ? [url] : [...list, url]));
            } catch (e) {
                notify(e.message, 'error');
            }
            setSending((s) => s.filter((x) => x !== p));
            URL.revokeObjectURL(p.url);
        }
        onBusy?.(false);
    };

    return (
        <div className={styles.photos} data-over={over || undefined}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files); }}>
            {value.map((src, i) => (
                <div key={src} className={styles.photo}>
                    <Photo src={src} sizes="200px" alt={`Photo ${i + 1}`} />
                    {max > 1 && (i === 0 ? value.length > 1 && <span>Principale</span> : <button type="button" className={styles.first} onClick={() => onChange((list) => [src, ...list.filter((x) => x !== src)])}>En premier</button>)}
                    <button type="button" className={styles.remove} aria-label="Retirer cette photo" onClick={() => onChange((list) => list.filter((x) => x !== src))}><X size={18} strokeWidth={2.4} /></button>
                </div>
            ))}
            {sending.map((p) => (
                // eslint-disable-next-line @next/next/no-img-element
                <div key={p.url} className={styles.photo} data-sending><img src={p.url} alt="" /><Leaf /></div>
            ))}
            {(max === 1 ? !value.length && !sending.length : room > 0) && (
                <label className={styles.add} htmlFor={input}>
                    <ImagePlus size={26} strokeWidth={1.7} aria-hidden="true" />
                    <span>{value.length ? 'Ajouter' : 'Choisir une photo'}</span>
                </label>
            )}
            <input id={input} type="file" accept="image/jpeg,image/png,image/webp" multiple={max > 1} className="sr-only" onChange={(e) => { add(e.target.files); e.target.value = ''; }} />
        </div>
    );
}
