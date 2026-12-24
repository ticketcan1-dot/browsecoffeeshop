'use client';
import { useState } from 'react';
import { AnimatePresence, Reorder, useDragControls } from 'framer-motion';
import { Plus } from 'lucide-react';
import { plural } from '@/lib/format';
import { useData } from '@/lib/use-data';
import Photo from '@/components/Photo';
import Photos from './Photos';
import { useAdmin } from './Shell';
import { Field, Handle, Loading, Page, Panel, Sure, Toggle } from './ui';
import form from './ProductForm.module.css';
import styles from './List.module.css';

function Editor({ item, position, onClose, onSaved, onDeleted }) {
    const { save, canEdit } = useAdmin();
    const start = { name: item?.name || '', description: item?.description || '', photos: item?.image ? [item.image] : [], isActive: item?.isActive !== false };
    const [data, setData] = useState(start);
    const [busy, setBusy] = useState(false);
    const [uploading, setUploading] = useState(false);
    const set = (key, value) => setData((d) => ({ ...d, [key]: typeof value === 'function' ? value(d[key]) : value }));

    const submit = async () => {
        setBusy(true);
        const { photos, ...rest } = data;
        const saved = await save(item ? `/api/admin/collections/${item._id}` : '/api/admin/collections', { method: item ? 'PATCH' : 'POST', body: { ...rest, image: photos[0] || '', ...(!item && { position }) } }, 'Collection enregistrée.');
        setBusy(false);
        if (saved) onSaved(saved);
    };

    return (
        <Panel
            title={item ? 'Modifier la collection' : 'Nouvelle collection'} onClose={onClose} onSubmit={submit} dirty={!busy && JSON.stringify(data) !== JSON.stringify(start)}
            footer={(
                <>
                    {item && <Sure label="Supprimer" question="Supprimer pour de bon ?" disabled={!canEdit} onConfirm={async () => { if (await save(`/api/admin/collections/${item._id}`, { method: 'DELETE' }, 'Collection supprimée, ses produits restent sur la carte.')) onDeleted(item._id); }} />}
                    <button className="btn" disabled={busy || uploading || !canEdit}>{busy ? 'Enregistrement…' : 'Enregistrer'}</button>
                </>
            )}
        >
            <div className={form.fields}>
                <Field label="Nom" wide hint="Le premier mot s’affiche en grandes lettres pleines, la suite en fines : « Brunch all-day »."><input value={data.name} onChange={(e) => set('name', e.target.value)} required maxLength={60} autoComplete="off" /></Field>
                <Field label="Phrase d’accroche" wide><textarea value={data.description} onChange={(e) => set('description', e.target.value)} rows={2} maxLength={200} /></Field>
                <Field label="Photo" wide as="div" hint="Format vertical 4:5, comme les produits. Sans photo, celle du premier produit est utilisée."><Photos max={1} value={data.photos} onChange={(v) => set('photos', v)} onBusy={setUploading} /></Field>
                <div className={form.visible}><span>Visible sur la carte</span><Toggle checked={data.isActive} onChange={(v) => set('isActive', v)} label="Visible sur la carte" /></div>
            </div>
        </Panel>
    );
}

function Row({ item, count, onOpen, onToggle, onMove, onDrop, locked }) {
    const controls = useDragControls();
    return (
        <Reorder.Item value={item} as="li" className={styles.row} data-off={item.isActive === false || undefined} dragListener={false} dragControls={controls} onDragEnd={onDrop}>
            {locked ? <span /> : <Handle controls={controls} label={item.name} onMove={onMove} />}
            <button type="button" className={styles.open} onClick={onOpen}>
                <span className={styles.thumb}>{item.image && <Photo src={item.image} sizes="80px" />}</span>
                <span className={styles.what}><strong>{item.name}</strong><span>{plural(count, 'produit')}{item.isActive === false && ', masquée'}</span></span>
            </button>
            <Toggle checked={item.isActive !== false} onChange={onToggle} label={`${item.name} visible sur la carte`} />
        </Reorder.Item>
    );
}

export default function Collections() {
    const { save, canEdit } = useAdmin();
    const collections = useData('/api/admin/collections');
    const dishes = useData('/api/admin/dishes');
    const [editing, setEditing] = useState(null);
    if (!collections.data || !dishes.data) return <Loading error={collections.error || dishes.error} retry={() => { collections.load(); dishes.load(); }} />;

    const list = collections.data;
    const replace = (saved) => collections.set((l) => (l.some((c) => c._id === saved._id) ? l.map((c) => (c._id === saved._id ? saved : c)) : [...l, saved]));
    const keep = (ordered) => ordered.forEach((c, position) => {
        if (c.position === position) return;
        replace({ ...c, position });
        save(`/api/admin/collections/${c._id}`, { method: 'PATCH', body: { position } });
    });
    const move = (index, step) => {
        const next = [...list];
        const [item] = next.splice(index, 1);
        next.splice(Math.max(0, Math.min(list.length - 1, index + step)), 0, item);
        collections.set(() => next);
        keep(next);
    };

    return (
        <Page first={plural(list.length, 'collection')} second="dans l’ordre de la carte"
            actions={<button type="button" className="btn" disabled={!canEdit} onClick={() => setEditing('new')}><Plus size={20} aria-hidden="true" /> Ajouter une collection</button>}>
            <Reorder.Group as="ul" axis="y" values={list} onReorder={(next) => collections.set(() => next)} className={styles.list}>
                {list.map((c, i) => (
                    <Row key={c._id} item={c} locked={!canEdit || list.length < 2} count={dishes.data.filter((d) => d.collection === c._id).length} onOpen={() => setEditing(c)} onDrop={() => keep(list)} onMove={(step) => move(i, step)}
                        onToggle={async (isActive) => { replace({ ...c, isActive }); if (!await save(`/api/admin/collections/${c._id}`, { method: 'PATCH', body: { isActive } }, isActive ? `${c.name} est sur la carte.` : `${c.name} et ses produits sont masqués.`)) replace(c); }} />
                ))}
            </Reorder.Group>
            {!list.length && <p className={styles.none}>Une collection regroupe vos produits : boissons, brunch, desserts…</p>}
            <AnimatePresence>
                {editing && (
                    <Editor key={editing._id || 'new'} item={editing === 'new' ? null : editing} position={list.length} onClose={() => setEditing(null)} onSaved={(c) => { replace(c); setEditing(null); }}
                        onDeleted={(id) => { collections.set((l) => l.filter((c) => c._id !== id)); dishes.load(); setEditing(null); }} />
                )}
            </AnimatePresence>
        </Page>
    );
}
