'use client';
import { useMemo, useState } from 'react';
import { AnimatePresence, Reorder, useDragControls } from 'framer-motion';
import { Plus, Search, Trash2 } from 'lucide-react';
import { money, plural } from '@/lib/format';
import { useData } from '@/lib/use-data';
import Photo from '@/components/Photo';
import ProductForm from './ProductForm';
import { useAdmin } from './Shell';
import { Handle, Loading, Page, Toggle } from './ui';
import styles from './List.module.css';

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

function Row({ dish, currency, onOpen, onToggle, onMove, onDrop, locked }) {
    const controls = useDragControls();
    return (
        <Reorder.Item value={dish} as="li" className={styles.row} data-off={dish.isActive === false || undefined} dragListener={false} dragControls={controls} onDragEnd={onDrop}>
            {locked ? <span /> : <Handle controls={controls} label={dish.name} onMove={onMove} />}
            <button type="button" className={styles.open} onClick={onOpen}>
                <span className={styles.thumb}><Photo src={dish.image} sizes="80px" /></span>
                <span className={styles.what}>
                    <strong>{dish.name}</strong>
                    <span>{money(dish.price, currency)}{dish.isActive === false && ', masqué'}</span>
                </span>
            </button>
            <Toggle checked={dish.isActive !== false} onChange={onToggle} label={`${dish.name} visible sur la carte`} />
        </Reorder.Item>
    );
}

function Extra({ item, currency, onSave, onDelete }) {
    const [name, setName] = useState(item.name);
    const [price, setPrice] = useState(String(item.price).replace('.', ','));
    const keep = () => {
        const next = { name: name.trim(), price: Number(price.replace(',', '.')) || 0 };
        if (next.name && (next.name !== item.name || next.price !== item.price)) onSave(next, 'Supplément enregistré.');
    };
    return (
        <li className={styles.extra} data-off={item.isActive === false || undefined}>
            <input aria-label="Nom du supplément" value={name} maxLength={60} onChange={(e) => setName(e.target.value)} onBlur={keep} />
            <label><input aria-label={`Prix de ${item.name}`} inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} onBlur={keep} /> {currency}</label>
            <Toggle checked={item.isActive !== false} onChange={(isActive) => onSave({ isActive })} label={`${item.name} disponible`} />
            <button type="button" aria-label={`Supprimer ${item.name}`} onClick={onDelete}><Trash2 size={19} /></button>
        </li>
    );
}

export default function Products() {
    const { save, currency, canEdit } = useAdmin();
    const dishes = useData('/api/admin/dishes');
    const collections = useData('/api/admin/collections');
    const extras = useData('/api/admin/supplements');
    const [tab, setTab] = useState('dishes');
    const [editing, setEditing] = useState(null); // a product, "new" or null
    const [query, setQuery] = useState('');
    const [busy, setBusy] = useState(false);

    const groups = useMemo(() => {
        const list = dishes.data || [];
        const known = collections.data || [];
        const named = known.map((c) => ({ key: c._id, name: c.name, hidden: c.isActive === false, dishes: list.filter((d) => d.collection === c._id) }));
        const loose = list.filter((d) => !known.some((c) => c._id === d.collection));
        return [...named, { key: 'none', name: 'Sans collection', dishes: loose }].filter((g) => g.dishes.length);
    }, [dishes.data, collections.data]);

    if (!dishes.data || !collections.data || !extras.data) {
        return <Loading error={dishes.error || collections.error || extras.error} retry={() => { dishes.load(); collections.load(); extras.load(); }} />;
    }

    const replace = (saved) => dishes.set((list) => (list.some((d) => d._id === saved._id) ? list.map((d) => (d._id === saved._id ? saved : d)) : [...list, saved]));

    const toggle = async (dish, isActive) => {
        replace({ ...dish, isActive });
        if (!await save(`/api/admin/dishes/${dish._id}`, { method: 'PATCH', body: { isActive } }, isActive ? `${dish.name} est sur la carte.` : `${dish.name} est masqué.`)) replace(dish);
    };

    /** Shows the new order at once; `keep` also saves it. */
    const arrange = (ordered) => dishes.set((list) => {
        const place = new Map(ordered.map((d, i) => [d._id, i]));
        const slots = list.flatMap((d, i) => (place.has(d._id) ? [i] : []));
        const next = [...list];
        slots.forEach((slot, i) => { next[slot] = ordered[i]; });
        return next;
    });
    const keep = (group) => group.forEach((d, position) => {
        if (d.position === position) return;
        replace({ ...d, position });
        save(`/api/admin/dishes/${d._id}`, { method: 'PATCH', body: { position } });
    });
    const move = (group, index, step) => {
        const next = [...group];
        const [item] = next.splice(index, 1);
        next.splice(Math.max(0, Math.min(group.length - 1, index + step)), 0, item);
        arrange(next);
        keep(next);
    };

    const search = plain(query.trim());
    const found = search && dishes.data.filter((d) => plain(`${d.name} ${d.description}`).includes(search));

    if (!dishes.data.length && !editing) {
        return (
            <Page first="Votre carte" second="commence ici">
                <div className={styles.start}>
                    <p>Ajoutez votre premier produit, ou partez de la carte d’exemple : 9 produits avec leurs photos, 3 collections, 8 suppléments. Vous pourrez tout modifier ensuite.</p>
                    <div>
                        <button type="button" className="btn" disabled={!canEdit} onClick={() => setEditing('new')}>Ajouter un produit</button>
                        <button type="button" className="btn btn--ligne" disabled={!canEdit || busy} onClick={async () => {
                            setBusy(true);
                            if (await save('/api/admin/demo', { method: 'POST' }, 'La carte d’exemple est en place.')) await Promise.all([dishes.load(), collections.load(), extras.load()]);
                            setBusy(false);
                        }}>{busy ? 'Installation…' : 'Utiliser la carte d’exemple'}</button>
                    </div>
                </div>
            </Page>
        );
    }

    return (
        <Page
            first={plural(dishes.data.length, 'produit')}
            second={`dans ${plural(collections.data.length, 'collection')}`}
            actions={<button type="button" className="btn" disabled={!canEdit} onClick={() => setEditing('new')}><Plus size={20} aria-hidden="true" /> Ajouter un produit</button>}
        >
            <div className={styles.tools}>
                <div className={styles.tabs} role="tablist">
                    <button type="button" role="tab" aria-selected={tab === 'dishes'} onClick={() => setTab('dishes')}>Produits</button>
                    <button type="button" role="tab" aria-selected={tab === 'extras'} onClick={() => setTab('extras')}>Suppléments</button>
                </div>
                {tab === 'dishes' && dishes.data.length > 6 && <label className={styles.search}><Search size={19} aria-hidden="true" /><input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher" aria-label="Chercher un produit" /></label>}
            </div>

            {tab === 'extras' ? (
                <>
                    <ul className={styles.extras}>
                        {extras.data.map((x) => (
                            <Extra key={x._id} item={x} currency={currency}
                                onSave={async (body, message) => { const saved = await save(`/api/admin/supplements/${x._id}`, { method: 'PATCH', body }, message); if (saved) extras.set((l) => l.map((y) => (y._id === x._id ? saved : y))); }}
                                onDelete={async () => { if (await save(`/api/admin/supplements/${x._id}`, { method: 'DELETE' }, `${x.name} est supprimé.`)) { extras.set((l) => l.filter((y) => y._id !== x._id)); dishes.load(); } }} />
                        ))}
                    </ul>
                    <button type="button" className="btn btn--ligne" disabled={!canEdit} onClick={async () => { const made = await save('/api/admin/supplements', { method: 'POST', body: { name: 'Nouveau supplément', price: 0, isActive: false } }); if (made) extras.set((l) => [...l, made]); }}><Plus size={20} aria-hidden="true" /> Ajouter un supplément</button>
                </>
            ) : search ? (
                <ul className={styles.list}>
                    {found.map((d) => <Reorder.Group key={d._id} as="div" axis="y" values={[d]} onReorder={() => {}}><Row dish={d} locked currency={currency} onOpen={() => setEditing(d)} onToggle={(v) => toggle(d, v)} /></Reorder.Group>)}
                    {!found.length && <p className={styles.none}>Aucun produit ne correspond.</p>}
                </ul>
            ) : groups.map((g) => (
                <section key={g.key} className={styles.group}>
                    <h2>{g.name}{g.hidden && <small> collection masquée</small>}</h2>
                    <Reorder.Group as="ul" axis="y" values={g.dishes} onReorder={arrange} className={styles.list}>
                        {g.dishes.map((d, i) => (
                            <Row key={d._id} dish={d} currency={currency} locked={!canEdit || g.dishes.length < 2} onOpen={() => setEditing(d)} onToggle={(v) => toggle(d, v)} onDrop={() => keep(g.dishes)} onMove={(step) => move(g.dishes, i, step)} />
                        ))}
                    </Reorder.Group>
                </section>
            ))}

            <AnimatePresence>
                {editing && (
                    <ProductForm
                        key={editing._id || 'new'}
                        dish={editing === 'new' ? null : editing}
                        collections={collections.data}
                        supplements={extras.data}
                        onClose={() => setEditing(null)}
                        onSaved={(d) => { replace(d); setEditing(null); }}
                        onDeleted={(id) => { dishes.set((l) => l.filter((d) => d._id !== id)); setEditing(null); }}
                        onCollection={(c) => collections.set((l) => [...l, c])}
                        onSupplement={(s) => extras.set((l) => [...l, s])}
                    />
                )}
            </AnimatePresence>
        </Page>
    );
}
