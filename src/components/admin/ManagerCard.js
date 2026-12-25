'use client';
import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Printer, QrCode as Icon } from 'lucide-react';
import { useData } from '@/lib/use-data';
import { Barcode, QrCode } from '@/components/code/Codes';
import { useAdmin } from './Shell';
import { Panel, Sure } from './ui';
import styles from './Access.module.css';

/** The manager's own card: scanning it opens their space, without e-mail or password. */
export default function ManagerCard() {
    const { save } = useAdmin();
    const card = useData('/api/admin/badge');
    const [open, setOpen] = useState(false);
    const [busy, setBusy] = useState(false);
    const send = async (method, message) => {
        setBusy(true);
        const saved = await save('/api/admin/badge', { method }, message);
        setBusy(false);
        if (saved || method === 'DELETE') card.set(() => saved);
        return saved;
    };
    return (
        <section className={styles.mine}>
            <h2>Mon code de connexion</h2>
            <p>Scannez-le sur la page de connexion pour ouvrir votre espace, sans e-mail ni mot de passe. Gardez-le pour vous : il donne accès à tout.</p>
            <button type="button" className="btn btn--ligne" disabled={busy || card.data === undefined} onClick={async () => { if (card.data || await send('POST')) setOpen(true); }}>
                <Icon size={20} aria-hidden="true" /> {card.data ? 'Voir mon code' : 'Créer mon code'}
            </button>
            <AnimatePresence>
                {open && card.data && (
                    <Panel title="Mon code de connexion" onClose={() => setOpen(false)}>
                        <div className={styles.access}>
                            <p>Avec un téléphone, scannez le QR code. À la caisse, votre lecteur peut lire l’un ou l’autre.</p>
                            <QrCode text={card.data.link} className={styles.qr} title="QR code du responsable" />
                            <div className={styles.barcode}><Barcode text={card.data.code} /></div>
                            <div className={styles.actions}>
                                <a className="btn" href="/admin/imprimer?carte=moi"><Printer size={20} aria-hidden="true" /> Imprimer ma carte</a>
                                <Sure label="Changer le code" question="L’ancien ne marchera plus. Changer ?" disabled={busy} onConfirm={() => send('POST', 'Nouveau code créé.')} />
                                <Sure label="Supprimer le code" question="Supprimer ce code ?" disabled={busy} onConfirm={async () => { await send('DELETE', 'Code supprimé.'); setOpen(false); }} />
                            </div>
                        </div>
                    </Panel>
                )}
            </AnimatePresence>
        </section>
    );
}
