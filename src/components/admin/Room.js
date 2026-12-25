'use client';
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Copy, Plus, Printer, QrCode as Icon, X } from 'lucide-react';
import { useData } from '@/lib/use-data';
import { QrCode } from '@/components/code/Codes';
import { useAdmin } from './Shell';
import { Field, Loading, Page, Panel, Sure } from './ui';
import card from './Access.module.css';
import styles from './Room.module.css';

export default function Room() {
    const { save, notify, canEdit } = useAdmin();
    const team = useData('/api/admin/staff');
    const tables = useData('/api/admin/tables');
    const [name, setName] = useState('');
    const [table, setTable] = useState('');
    const [access, setAccess] = useState(null); // { _id, name, pin, link }
    if (!team.data || !tables.data) return <Loading error={team.error || tables.error} retry={() => { team.load(); tables.load(); }} />;

    const state = (m) => {
        if (!m.isActive) return 'Accès retiré';
        if (!m.lastSeenAt) return 'Pas encore connecté';
        return `Dernière connexion le ${new Date(m.lastSeenAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}`;
    };
    const show = async (member) => {
        const found = await save(`/api/admin/staff/${member._id}`);
        if (found) setAccess(found);
    };
    const renew = async (member, message) => {
        const made = await save(`/api/admin/staff/${member._id}`, { method: 'POST' }, message);
        if (made) { setAccess(made); team.load(); }
    };
    const addMember = async (event) => {
        event.preventDefault();
        const made = await save('/api/admin/staff', { method: 'POST', body: { name } });
        if (!made) return;
        setName('');
        team.set((l) => [...l, made]);
        show(made);
    };
    const addTable = async (event) => {
        event.preventDefault();
        const made = await save('/api/admin/tables', { method: 'POST', body: { number: table } });
        if (!made) return;
        setTable('');
        tables.set((l) => [...l, made].sort((a, b) => a.number.localeCompare(b.number, 'fr', { numeric: true })));
    };

    return (
        <Page first="La salle" second="votre équipe, vos tables">
            <div className={styles.columns}>
                <section>
                    <h2>L’équipe</h2>
                    <p className={styles.about}>Donnez à chaque serveur son code ou son QR code : il se connecte avec, puis scanne les paniers des clients.</p>
                    <ul className={styles.team}>
                        {team.data.map((m) => (
                            <li key={m._id}>
                                <p><strong>{m.name}</strong><span>{state(m)}</span></p>
                                {m.isActive
                                    ? <button type="button" className="btn btn--ligne" onClick={() => show(m)}><Icon size={18} aria-hidden="true" /> Son code</button>
                                    : <button type="button" className="btn btn--ligne" disabled={!canEdit} onClick={() => renew(m)}>Redonner l’accès</button>}
                                {m.isActive
                                    ? <Sure key="off" label="Retirer" question="Déconnecter ?" disabled={!canEdit} onConfirm={async () => { const saved = await save(`/api/admin/staff/${m._id}`, { method: 'PATCH', body: {} }, `${m.name} n’a plus accès.`); if (saved) team.load(); }} />
                                    : <Sure key="delete" label="Supprimer" question="Supprimer ?" disabled={!canEdit} onConfirm={async () => { if (await save(`/api/admin/staff/${m._id}`, { method: 'DELETE' }, `${m.name} est supprimé de l’équipe.`)) team.set((l) => l.filter((x) => x._id !== m._id)); }} />}
                            </li>
                        ))}
                    </ul>
                    <form className={styles.add} onSubmit={addMember}>
                        <Field label="Ajouter quelqu’un"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom" required maxLength={40} autoComplete="off" /></Field>
                        <button className="btn" disabled={!canEdit}><Plus size={20} aria-hidden="true" /> Ajouter</button>
                    </form>
                    {team.data.some((m) => m.isActive) && <a className="btn btn--ligne" href="/admin/imprimer?carte=equipe"><Printer size={20} aria-hidden="true" /> Imprimer les cartes de l’équipe</a>}
                </section>

                <section>
                    <h2>Les tables</h2>
                    <p className={styles.about}>Posez leur QR code sur chaque table : la carte s’ouvre et le serveur n’a plus à choisir le numéro.</p>
                    <ul className={styles.tables}>
                        {tables.data.map((t) => (
                            <li key={t._id}>{t.number}<button type="button" aria-label={`Supprimer la table ${t.number}`} disabled={!canEdit} onClick={async () => { if (await save(`/api/admin/tables/${t._id}`, { method: 'DELETE' }, `Table ${t.number} supprimée.`)) tables.set((l) => l.filter((x) => x._id !== t._id)); }}><X size={15} strokeWidth={2.6} /></button></li>
                        ))}
                    </ul>
                    <form className={styles.add} onSubmit={addTable}>
                        <Field label="Ajouter une table"><input value={table} onChange={(e) => setTable(e.target.value)} placeholder="13, Terrasse 2…" required maxLength={20} autoComplete="off" /></Field>
                        <button className="btn" disabled={!canEdit}><Plus size={20} aria-hidden="true" /> Ajouter</button>
                    </form>
                    {tables.data.length > 0 && <a className="btn btn--ligne" href="/admin/imprimer"><Printer size={20} aria-hidden="true" /> Imprimer les QR codes</a>}
                </section>
            </div>

            <AnimatePresence>
                {access && (
                    <Panel title={`Le code de ${access.name}`} onClose={() => setAccess(null)}>
                        <div className={card.access}>
                            <p>{access.name} scanne ce QR code avec son téléphone, ou choisit son nom sur la page « Espace serveur » et tape son code.</p>
                            <QrCode text={access.link} className={card.qr} title={`QR code de ${access.name}`} />
                            <p className={card.pin}><span>Code à 6 chiffres</span><strong>{access.pin.slice(0, 3)} {access.pin.slice(3)}</strong></p>
                            <div className={card.actions}>
                                <a className="btn" href={`/admin/imprimer?carte=${access._id}`}><Printer size={20} aria-hidden="true" /> Imprimer sa carte</a>
                                <button type="button" className="btn btn--ligne" onClick={() => navigator.clipboard.writeText(access.link).then(() => notify('Lien copié, envoyez-le-lui.'), () => notify('La copie est bloquée par le navigateur.', 'error'))}><Copy size={19} aria-hidden="true" /> Copier le lien</button>
                                <Sure key={access.pin} label="Changer le code" question="Déconnecter et changer ?" disabled={!canEdit} onConfirm={() => renew(access, 'Nouveau code créé, l’ancien ne marche plus.')} />
                            </div>
                        </div>
                    </Panel>
                )}
            </AnimatePresence>
        </Page>
    );
}
