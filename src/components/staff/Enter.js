'use client';
import { useEffect, useRef, useState } from 'react';
import { signInWithBadge } from '@/lib/badge-sign-in';
import Logo, { Leaf } from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import styles from './Door.module.css';

/** The page a card's QR code opens. The code is after the "#" of the address: it is read, then erased. */
export default function Enter({ space, next, back }) {
    const [error, setError] = useState(null);
    const started = useRef(false);
    useEffect(() => {
        if (started.current) return;
        started.current = true;
        const code = window.location.href;
        window.history.replaceState(null, '', window.location.pathname);
        signInWithBadge(code, space).then((problem) => (problem ? setError(problem) : window.location.replace(next)));
    }, [space, next]);

    return (
        <main className={styles.door}>
            <Logo className={styles.logo} />
            <Title as="h1" size="xl" first="Bienvenue" second={space === 'manager' ? 'dans votre espace' : 'dans l’équipe'} />
            <div className={styles.form}>
                {error
                    ? <><p className={styles.error} role="alert">{error}</p><a className="btn btn--creme" href={back}>Se connecter autrement</a></>
                    : <p className={styles.wait} role="status"><Leaf /> Connexion…</p>}
            </div>
            <span className={styles.manager} />
        </main>
    );
}
