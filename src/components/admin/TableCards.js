'use client';
import { Printer } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import { QrCode } from '@/components/code/Codes';
import styles from './TableCards.module.css';

/** Cards to cut out and place on the tables, four per A4 page. */
export default function TableCards({ tables, origin }) {
    return (
        <main className={styles.page}>
            <header className={styles.bar}>
                <a href="/admin/salle">Retour</a>
                <p>Ces codes ouvrent {origin.replace(/^https?:\/\//, '')}</p>
                <button type="button" className="btn" onClick={() => window.print()}><Printer size={20} aria-hidden="true" /> Imprimer</button>
            </header>
            <div className={styles.sheet}>
                {tables.map((t) => (
                    <article key={t} className={styles.card}>
                        <Logo className={styles.logo} title="" />
                        <QrCode text={`${origin}/?table=${encodeURIComponent(t)}`} className={styles.qr} title={`QR code de la table ${t}`} />
                        <Title as="h2" size="s" first="Scannez," second="composez, montrez" className={styles.words} />
                        <p>{/^\d+$/.test(t) ? `Table ${t}` : t}</p>
                    </article>
                ))}
            </div>
        </main>
    );
}
