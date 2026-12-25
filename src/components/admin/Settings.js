'use client';
import { useEffect, useState } from 'react';
import Image from 'next/image';
import { signOut } from 'next-auth/react';
import { FRAMES, SCENES, filmImage } from '@/content/film';
import { useData } from '@/lib/use-data';
import ManagerCard from './ManagerCard';
import { useAdmin } from './Shell';
import { Field, Loading, Page, Toggle } from './ui';
import form from './ProductForm.module.css';
import styles from './Settings.module.css';

/** The image that shows a scene best: the middle of its pause. */
const thumb = ({ hold }) => {
    const wanted = (hold[0] + hold[1]) / 2;
    return filmImage(FRAMES.reduce((best, f, i) => (Math.abs(f - wanted) < Math.abs(FRAMES[best] - wanted) ? i : best), 0));
};

export default function Settings() {
    const { save, canEdit } = useAdmin();
    const settings = useData('/api/admin/settings');
    const dishes = useData('/api/admin/dishes');
    const [data, setData] = useState(null);
    const [busy, setBusy] = useState(false);
    const cafe = settings.data?.cafe;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    useEffect(() => { if (cafe) setData((d) => d || cafe); }, [cafe]);
    if (!data || !dishes.data) return <Loading error={settings.error || dishes.error} retry={() => { settings.load(); dishes.load(); }} />;

    const input = (key) => ({ value: data[key] ?? '', onChange: (e) => setData((d) => ({ ...d, [key]: e.target.value })) });
    const dirty = JSON.stringify(data) !== JSON.stringify(cafe);
    const { endsAt } = settings.data.access;

    const send = async (body, message) => {
        setBusy(true);
        const saved = await save('/api/admin/settings', { method: 'PATCH', body }, message);
        setBusy(false);
        if (!saved) return;
        settings.set(() => saved);
        setData((d) => ({ ...d, ...Object.fromEntries(Object.keys(body).map((k) => [k, saved.cafe[k]])) }));
    };

    return (
        <Page first="Réglages" second="du café">
            <div className={styles.orders}>
                <div>
                    <h2>{cafe.acceptsOrders ? 'Les commandes sont ouvertes' : 'Les commandes sont fermées'}</h2>
                    <p>{cafe.acceptsOrders ? 'Les clients reçoivent un code en ouvrant leur panier.' : 'La carte reste visible, mais les paniers n’ont pas de code.'}</p>
                </div>
                <Toggle checked={cafe.acceptsOrders} disabled={!canEdit || busy} label="Commandes ouvertes" onChange={(acceptsOrders) => send({ acceptsOrders }, acceptsOrders ? 'Commandes ouvertes.' : 'Commandes fermées.')} />
            </div>

            <ManagerCard />

            <form className={styles.form} onSubmit={(e) => { e.preventDefault(); send(data, 'Réglages enregistrés.'); }}>
                <section>
                    <h2>Le café</h2>
                    <div className={form.fields}>
                        <Field label="Nom"><input {...input('name')} required maxLength={80} /></Field>
                        <Field label="Monnaie"><input {...input('currency')} required maxLength={6} /></Field>
                        <Field label="Adresse" wide><input {...input('address')} autoComplete="street-address" /></Field>
                        <Field label="Ville"><input {...input('city')} /></Field>
                        <Field label="Téléphone"><input {...input('phone')} inputMode="tel" /></Field>
                        <Field label="Horaires" wide><textarea {...input('openingHours')} rows={3} maxLength={400} placeholder={'Lundi au vendredi, 8 h à 22 h\nSamedi et dimanche, 9 h à 23 h'} /></Field>
                        <Field label="Instagram" wide><input {...input('instagram')} placeholder="@votrecafe" maxLength={60} /></Field>
                        <Field label="Présentation" wide><textarea {...input('description')} rows={2} maxLength={600} /></Field>
                    </div>
                </section>

                <section>
                    <h2>Le film de l’accueil</h2>
                    <p>Pendant chaque scène, vos clients peuvent ajouter ce produit à leur panier.</p>
                    <div className={styles.scenes}>
                        {SCENES.map((scene) => {
                            const same = dishes.data.find((d) => d.name.toLowerCase() === scene.dish.toLowerCase());
                            return (
                                <label key={scene.key}>
                                    <span className={styles.image}><Image src={thumb(scene)} alt="" fill sizes="140px" style={{ objectFit: 'cover' }} /></span>
                                    <span>{scene.label}</span>
                                    <select value={data.filmDishes[scene.key] || ''} onChange={(e) => setData((d) => ({ ...d, filmDishes: { ...d.filmDishes, [scene.key]: e.target.value } }))}>
                                        <option value="">{same ? `${same.name} (automatique)` : 'Aucun produit'}</option>
                                        {dishes.data.map((d) => <option key={d._id} value={d._id}>{d.name}</option>)}
                                    </select>
                                </label>
                            );
                        })}
                    </div>
                </section>
                {dirty && <div className={styles.save}><button className="btn" disabled={!canEdit || busy}>{busy ? 'Enregistrement…' : 'Enregistrer les réglages'}</button></div>}
            </form>

            <div className={styles.end}>
                {endsAt && <p>Abonnement actif jusqu’au {new Date(endsAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.</p>}
                <button type="button" className="btn btn--ligne" onClick={() => signOut({ redirectTo: '/admin/login' })}>Se déconnecter</button>
            </div>
        </Page>
    );
}
