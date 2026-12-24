'use client';
import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { readCode } from '@/lib/code-text';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import styles from './Door.module.css';

/** Seen by a customer who scans a ticket, or by a waiter whose phone is not connected yet. */
export default function Door({ ticket, access = '', removed }) {
    const [code, setCode] = useState(access);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(removed || null);
    const next = `/serveur${ticket ? `?c=${ticket}` : ''}`;

    const connect = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        const result = await signIn('staff', { code: readCode(code), redirect: false }).catch(() => null);
        if (result?.ok && !result.error) return window.location.replace(next);
        setBusy(false);
        setError(result ? 'Ce code a déjà servi, ou il a expiré. Demandez-en un nouveau au responsable.' : 'Pas de connexion. Réessayez.');
    };

    const words = access ? ['Bienvenue', 'dans l’équipe'] : ticket ? ['Ce code', 'est pour votre serveur'] : ['Espace', 'serveur'];
    return (
        <main className={styles.door}>
            <Logo className={styles.logo} />
            <Title as="h1" size="xl" first={words[0]} second={words[1]} />
            {ticket && !access && (
                <div className={styles.guest}>
                    <p>Montrez-lui simplement l’écran du client : il le scanne avec son téléphone, c’est commandé.</p>
                    <a href="/panier" className="btn btn--creme">Voir mon panier</a>
                </div>
            )}
            <form className={styles.form} onSubmit={connect}>
                {access ? <p>Ce téléphone pourra scanner les paniers des clients et suivre les commandes.</p> : (
                    <label>
                        <span>{ticket ? 'Vous faites partie de l’équipe ? Votre code d’accès' : 'Votre code d’accès, donné par le responsable'}</span>
                        <input value={code} onChange={(e) => setCode(readCode(e.target.value).slice(0, 8))} autoComplete="off" autoCapitalize="characters" autoCorrect="off" spellCheck={false} placeholder="8 caractères" />
                    </label>
                )}
                {error && <p className={styles.error} role="alert">{error}</p>}
                <button className={`btn ${ticket && !access ? 'btn--ligne' : 'btn--creme'}`} disabled={busy || readCode(code).length !== 8}>{busy ? 'Connexion…' : 'Connecter ce téléphone'}</button>
            </form>
            <a className={styles.manager} href={`/admin/login?next=${encodeURIComponent(next)}`}>Je suis responsable</a>
        </main>
    );
}
