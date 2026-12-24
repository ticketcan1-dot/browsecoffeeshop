'use client';
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Copy, Plus, Printer, X } from 'lucide-react';
import { useData } from '@/lib/use-data';
import { useNow } from '@/lib/use-now';
import { QrCode } from '@/components/code/Codes';
import { useAdmin } from './Shell';
import { Field, Loading, Page, Panel, Sure } from './ui';
import styles from './Room.module.css';

export default function Room() {
    const { save, notify, canEdit } = useAdmin();
    const team = useData('/api/admin/staff');
    const tables = useData('/api/admin/tables');
    const now = useNow();
    const [name, setName] = useState('');
    const [table, setTable] = useState('');
    const [access, setAccess] = useState(null); // { name, code, link }
    if (!team.data || !tables.data) return <Loading error={team.error || tables.error} retry={() => { team.load(); tables.load(); }} />;

    const state = (m) => (!m.isActive ? 'Accès retiré'
        : new Date(m.accessExpiresAt || 0).getTime() > now ? 'Code d’accès en attente'
            : m.lastSeenAt ? 'Téléphone connecté' : 'Pas encore connecté');

    const give = async (member) => {
        const made = await save(`/api/admin/staff/${member._id}`, { method: 'POST' });
        if (made) { setAccess(made); team.load(); }
    };
    const addMember = async (event) => {
        event.preventDefault();
        const made = await save('/api/admin/staff', { method: 'POST', body: { name } });
        if (!made) return;
        setName('');
        team.set((l) => [...l, made]);
        give(made);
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
                    <p className={styles.about}>Chaque serveur connecte son téléphone une seule fois, puis scanne les paniers des clients.</p>
                    <ul className={styles.team}>
                        {team.data.map((m) => (
                            <li key={m._id}>
                                <p><strong>{m.name}</strong><span>{state(m)}</span></p>
                                <button type="button" className="btn btn--ligne" disabled={!canEdit} onClick={() => give(m)}>{m.isActive && m.lastSeenAt ? 'Autre téléphone' : 'Donner l’accès'}</button>
                                {m.isActive && (m.lastSeenAt || m.accessExpiresAt)
                                    ? <Sure key="off" label="Retirer" question="Déconnecter ?" disabled={!canEdit} onConfirm={async () => { const saved = await save(`/api/admin/staff/${m._id}`, { method: 'PATCH', body: {} }, `${m.name} n’a plus accès.`); if (saved) team.load(); }} />
                                    : <Sure key="delete" label="Supprimer" question="Supprimer ?" disabled={!canEdit} onConfirm={async () => { if (await save(`/api/admin/staff/${m._id}`, { method: 'DELETE' }, `${m.name} est supprimé de l’équipe.`)) team.set((l) => l.filter((x) => x._id !== m._id)); }} />}
                            </li>
                        ))}
                    </ul>
                    <form className={styles.add} onSubmit={addMember}>
                        <Field label="Ajouter quelqu’un"><input value={name} onChange={(e) => setName(e.target.value)} placeholder="Prénom" required maxLength={40} autoComplete="off" /></Field>
                        <button className="btn" disabled={!canEdit}><Plus size={20} aria-hidden="true" /> Ajouter</button>
                    </form>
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
                    <Panel title={`L’accès de ${access.name}`} onClose={() => { setAccess(null); team.load(); }}>
                        <div className={styles.access}>
                            <p>Avec son téléphone, {access.name} scanne ce code puis appuie sur « Connecter ce téléphone ». Il marche une seule fois, pendant 24 heures.</p>
                            <QrCode text={access.link} className={styles.qr} title={`Code d’accès de ${access.name}`} />
                            <p className={styles.code}>{access.code.slice(0, 4)} {access.code.slice(4)}</p>
                            <button type="button" className="btn btn--ligne" onClick={() => navigator.clipboard.writeText(access.link).then(() => notify('Lien copié, envoyez-le-lui.'), () => notify('La copie est bloquée par le navigateur.', 'error'))}><Copy size={19} aria-hidden="true" /> Copier le lien</button>
                        </div>
                    </Panel>
                )}
            </AnimatePresence>
        </Page>
    );
}
