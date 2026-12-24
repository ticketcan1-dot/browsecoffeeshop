'use client';
import { useMemo, useState } from 'react';
import { Copy, Plus, X } from 'lucide-react';
import { money } from '@/lib/format';
import { photoPrompt } from '@/lib/prompt';
import Photo from '@/components/Photo';
import card from '@/components/menu/ProductCard.module.css';
import Photos from './Photos';
import { useAdmin } from './Shell';
import { Chips, Field, Panel, Sure, Toggle } from './ui';
import styles from './ProductForm.module.css';

const ALLERGENS = ['Gluten', 'Lait', 'Œuf', 'Fruits à coque', 'Arachide', 'Soja', 'Sésame', 'Poisson'];
const TAGS = ['Nouveau', 'Signature', 'Végétarien', 'Vegan', 'Sans gluten', 'Sans sucre ajouté'];
const NEW = '__new';

const read = (d) => ({
    name: d?.name || '',
    description: d?.description || '',
    price: d ? String(d.price).replace('.', ',') : '',
    collection: d?.collection || '',
    newCollection: '',
    photos: d ? [d.image, ...(d.images || [])].filter(Boolean) : [],
    sizes: (d?.sizes || []).map((s) => ({ name: s.name, price: String(s.price || 0).replace('.', ',') })),
    supplements: (d?.supplements || []).map(String),
    ingredients: (d?.ingredients || []).map((i) => (i.quantity ? `${i.name} (${i.quantity})` : i.name)).join(', '),
    allergens: d?.allergens || [],
    tags: d?.tags || [],
    prepTime: d?.prepTime ?? '',
    calories: d?.calories ?? '',
    isActive: d?.isActive !== false,
});

const number = (text) => String(text).trim().replace(/\s/g, '').replace(',', '.');
const options = (list, chosen) => [...new Set([...list, ...chosen])].map((label) => ({ key: label, label }));

const body = (f) => ({
    name: f.name, description: f.description, price: number(f.price), collection: f.collection || null,
    image: f.photos[0] || '', images: f.photos.slice(1),
    sizes: f.sizes.map((s) => ({ name: s.name, price: number(s.price) })),
    supplements: f.supplements,
    ingredients: f.ingredients.split(/,(?![^(]*\))/).map((t) => t.trim()).filter(Boolean).map((t) => {
        const [, name, quantity] = t.match(/^(.*?)\s*(?:\((.*)\))?$/);
        return { name, quantity: quantity || '' };
    }),
    allergens: f.allergens, tags: f.tags, prepTime: number(f.prepTime), calories: number(f.calories), isActive: f.isActive,
});

export default function ProductForm({ dish, collections, supplements, onClose, onSaved, onDeleted, onCollection, onSupplement }) {
    const { save, notify, currency, canEdit } = useAdmin();
    const start = useMemo(() => read(dish), [dish]);
    const [form, setForm] = useState(start);
    const [busy, setBusy] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [extra, setExtra] = useState({ name: '', price: '' });
    const set = (key, value) => setForm((f) => ({ ...f, [key]: typeof value === 'function' ? value(f[key]) : value }));
    const input = (key) => ({ value: form[key], onChange: (e) => set(key, e.target.value) });
    const dirty = JSON.stringify(form) !== JSON.stringify(start);

    const submit = async () => {
        setBusy(true);
        const data = body(form);
        if (form.collection === NEW) {
            const made = await save('/api/admin/collections', { method: 'POST', body: { name: form.newCollection, position: collections.length } });
            if (!made) return setBusy(false);
            onCollection(made);
            set('collection', made._id);
            data.collection = made._id;
        }
        const saved = await save(dish ? `/api/admin/dishes/${dish._id}` : '/api/admin/dishes', { method: dish ? 'PATCH' : 'POST', body: data }, form.isActive ? 'Enregistré, vos clients le voient.' : 'Enregistré, masqué pour vos clients.');
        setBusy(false);
        if (saved) onSaved(saved);
    };

    const addSupplement = async () => {
        const made = await save('/api/admin/supplements', { method: 'POST', body: { name: extra.name, price: number(extra.price) || 0 } });
        if (!made) return;
        onSupplement(made);
        set('supplements', (list) => [...list, made._id]);
        setExtra({ name: '', price: '' });
    };

    const copyPrompt = async () => {
        try {
            await navigator.clipboard.writeText(photoPrompt(form));
            notify('Prompt copié. Collez-le dans Higgsfield.');
        } catch {
            notify('La copie est bloquée par le navigateur.', 'error');
        }
    };

    return (
        <Panel
            wide
            title={dish ? 'Modifier le produit' : 'Nouveau produit'}
            dirty={dirty && !busy}
            onClose={onClose}
            onSubmit={submit}
            footer={(
                <>
                    {dish && <Sure label="Supprimer" question="Supprimer pour de bon ?" disabled={!canEdit} onConfirm={async () => { if (await save(`/api/admin/dishes/${dish._id}`, { method: 'DELETE' }, 'Produit supprimé.')) onDeleted(dish._id); }} />}
                    <button className="btn" disabled={busy || uploading || !canEdit}>{uploading ? 'Photo en cours d’envoi…' : busy ? 'Enregistrement…' : 'Enregistrer'}</button>
                </>
            )}
        >
            <div className={styles.columns}>
                <div className={styles.preview} aria-hidden="true">
                    <p>Vu par vos clients</p>
                    <div className={card.card}>
                        <div className={card.open}>
                            <span className={card.photo}>
                                {form.photos[0] && <Photo src={form.photos[0]} sizes="320px" className={card.image} />}
                                {form.tags.includes('Nouveau') && <span className={card.tag}>Nouveau</span>}
                            </span>
                            <span className={card.text}>
                                <span className={card.name}>{form.name || 'Nom du produit'}</span>
                                <span className={card.price}>{form.sizes.some((s) => Number(number(s.price)) > 0) ? 'dès ' : ''}{money(number(form.price), currency)}</span>
                            </span>
                        </div>
                        <span className={card.add}><Plus size={22} strokeWidth={2.4} /></span>
                    </div>
                </div>

                <div className={styles.fields}>
                    <Field label="Photos" wide as="div" hint="La première est la photo principale. Format vertical 4:5, par exemple 1200 × 1500 pixels : elle s’affiche en entier.">
                        <Photos value={form.photos} onChange={(v) => set('photos', v)} onBusy={setUploading} />
                        <button type="button" className={styles.prompt} onClick={copyPrompt} disabled={!form.name.trim()}><Copy size={18} aria-hidden="true" /> Copier le prompt photo pour Higgsfield</button>
                    </Field>
                    <Field label="Nom" wide><input {...input('name')} required maxLength={60} autoComplete="off" /></Field>
                    <Field label="Description" wide><textarea {...input('description')} required rows={2} maxLength={400} /></Field>
                    <Field label={`Prix (${currency})`}><input {...input('price')} required inputMode="decimal" pattern="\s*\d+([.,]\d{1,2})?\s*" title="Un prix, par exemple 38 ou 38,50" autoComplete="off" /></Field>
                    <Field label="Collection">
                        <select {...input('collection')}>
                            <option value="">Sans collection</option>
                            {collections.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
                            <option value={NEW}>Nouvelle collection…</option>
                        </select>
                    </Field>
                    {form.collection === NEW && <Field label="Nom de la nouvelle collection" wide><input {...input('newCollection')} required maxLength={60} autoFocus /></Field>}

                    <Field label="Tailles" wide as="div" hint={form.sizes.length ? 'Le montant s’ajoute au prix. Mettez 0 pour la taille de base.' : 'Seulement si ce produit existe en plusieurs tailles.'}>
                        {form.sizes.map((s, i) => (
                            <div key={i} className={styles.pair}>
                                <input aria-label="Taille" placeholder="Grand" value={s.name} required maxLength={30} onChange={(e) => set('sizes', (list) => list.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
                                <input aria-label="En plus du prix" inputMode="decimal" value={s.price} onChange={(e) => set('sizes', (list) => list.map((x, k) => (k === i ? { ...x, price: e.target.value } : x)))} />
                                <button type="button" aria-label="Retirer cette taille" onClick={() => set('sizes', (list) => list.filter((_, k) => k !== i))}><X size={20} /></button>
                            </div>
                        ))}
                        <button type="button" className={styles.more} onClick={() => set('sizes', (list) => (list.length ? [...list, { name: '', price: '0' }] : [{ name: 'Moyen', price: '0' }, { name: 'Grand', price: '8' }]))}><Plus size={18} aria-hidden="true" /> Ajouter une taille</button>
                    </Field>

                    <Field label="Suppléments proposés" wide as="div">
                        <Chips value={form.supplements} onChange={(v) => set('supplements', v)} options={supplements.map((s) => ({ key: s._id, label: `${s.name}, ${money(s.price, currency)}` }))} />
                        <div className={styles.pair}>
                            <input aria-label="Nouveau supplément" placeholder="Nouveau supplément" value={extra.name} maxLength={60} onChange={(e) => setExtra({ ...extra, name: e.target.value })} />
                            <input aria-label="Prix du supplément" placeholder="Prix" inputMode="decimal" value={extra.price} onChange={(e) => setExtra({ ...extra, price: e.target.value })} />
                            <button type="button" aria-label="Créer ce supplément" disabled={!extra.name.trim()} onClick={addSupplement}><Plus size={20} /></button>
                        </div>
                    </Field>

                    <Field label="Ingrédients" wide hint="Séparés par des virgules."><input {...input('ingredients')} autoComplete="off" placeholder="Matcha, lait, glaçons" /></Field>
                    <Field label="Allergènes" wide as="div"><Chips value={form.allergens} onChange={(v) => set('allergens', v)} options={options(ALLERGENS, form.allergens)} /></Field>
                    <Field label="Étiquettes" wide as="div"><Chips value={form.tags} onChange={(v) => set('tags', v)} options={options(TAGS, form.tags)} /></Field>
                    <Field label="Préparation (minutes)"><input {...input('prepTime')} inputMode="numeric" autoComplete="off" /></Field>
                    <Field label="Calories (kcal)"><input {...input('calories')} inputMode="numeric" autoComplete="off" /></Field>
                    <div className={styles.visible}><span>Visible sur la carte</span><Toggle checked={form.isActive} onChange={(v) => set('isActive', v)} label="Visible sur la carte" /></div>
                </div>
            </div>
        </Panel>
    );
}
