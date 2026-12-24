'use client';
import { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import { QrCode } from '@/components/code/Codes';
import Paper from '@/components/code/Paper';
import styles from './HowTo.module.css';

const STEPS = [
    ['Composez', 'votre commande depuis la carte, à votre rythme.'],
    ['Affichez', 'votre panier : il a déjà son code.'],
    ['Montrez-le', 'au serveur. Il le scanne, c’est commandé.'],
];

/** What happens at the table, played with a real ticket. */
export default function HowTo() {
    const root = useRef(null);
    const [on, setOn] = useState(false);
    useEffect(() => {
        const seen = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { threshold: 0.45 });
        seen.observe(root.current);
        return () => seen.disconnect();
    }, []);

    return (
        <section className={styles.section}>
            <Title first="Montrez," second="c’est commandé" className={styles.title} />
            <ol className={styles.steps}>
                {STEPS.map(([verb, rest], i) => <li key={verb}><span aria-hidden="true">{i + 1}</span><p><strong>{verb}</strong> {rest}</p></li>)}
            </ol>
            <div ref={root} className={styles.scene} data-on={on || undefined} aria-hidden="true">
                <Paper className={styles.ticket}>
                    <Logo className={styles.logo} title="" />
                    <div className={styles.window}>
                        <QrCode text="https://browse.example/serveur?c=K7MX" className={styles.qr} />
                        <span className={styles.beam} />
                    </div>
                    <p className={styles.code}>K7MX</p>
                </Paper>
                <p className={styles.done}><Check size={22} strokeWidth={2.6} /> Table 7, commande reçue</p>
            </div>
        </section>
    );
}
