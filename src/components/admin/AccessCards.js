'use client';
import { Printer } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import { Barcode, QrCode } from '@/components/code/Codes';
import styles from './TableCards.module.css';

/** Sign-in cards to cut out: one per waiter, or the manager's own. */
export default function AccessCards({ cards, back }) {
    return (
        <main className={styles.page}>
            <header className={styles.bar}>
                <a href={back}>Retour</a>
                <p>À donner en main propre : chaque carte ouvre l’espace de son nom</p>
                <button type="button" className="btn" onClick={() => window.print()}><Printer size={20} aria-hidden="true" /> Imprimer</button>
            </header>
            <div className={styles.sheet}>
                {cards.map((c) => (
                    <article key={c.id} className={styles.card}>
                        <Logo className={styles.logo} title="" />
                        <QrCode text={c.link} className={styles.qr} title={`QR code de ${c.name}`} />
                        {c.barcode && <div className={styles.barcode}><Barcode text={c.barcode} /></div>}
                        <Title as="h2" size="s" first={c.name} second={c.role} className={styles.words} />
                        {c.pin && <p>Code : {c.pin.slice(0, 3)} {c.pin.slice(3)}</p>}
                    </article>
                ))}
            </div>
        </main>
    );
}
