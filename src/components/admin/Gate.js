'use client';
import { useState } from 'react';
import Link from 'next/link';
import { signIn, signOut } from 'next-auth/react';
import { api } from '@/lib/client';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import door from '@/components/staff/Door.module.css';
import styles from './Gate.module.css';

const REASONS = {
    pending: 'Votre compte est en cours de validation.',
    rejected: 'Votre demande de compte a été refusée.',
    suspended: 'Votre compte est suspendu. Contactez l’administrateur.',
};

const Frame = ({ first, second, children }) => (
    <main className={door.door}>
        <Link href="/" className={styles.home} aria-label="Voir le site"><Logo className={door.logo} /></Link>
        <Title as="h1" size="xl" first={first} second={second} className={styles.title} />
        {children}
    </main>
);

export function Login({ next, email = '' }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const submit = async (event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        setBusy(true);
        setError(null);
        const result = await signIn('credentials', { email: form.get('email'), password: form.get('password'), redirect: false }).catch(() => null);
        if (result?.ok && !result.error) return window.location.replace(next);
        setBusy(false);
        setError(!result ? 'Pas de connexion. Réessayez.' : REASONS[result.code] || 'E-mail ou mot de passe incorrect.');
    };
    return (
        <Frame first="Espace" second="responsable">
            <form className={`${door.form} ${styles.form}`} onSubmit={submit}>
                <label><span>E-mail</span><input name="email" type="email" required autoComplete="username" defaultValue={email} /></label>
                <label><span>Mot de passe</span><input name="password" type="password" required autoComplete="current-password" /></label>
                {error && <p className={door.error} role="alert">{error}</p>}
                <button className="btn btn--creme" disabled={busy}>{busy ? 'Connexion…' : 'Se connecter'}</button>
            </form>
            <a className={door.manager} href="/serveur">Espace serveur</a>
        </Frame>
    );
}

/** Before the first opening: the site runs, but nothing links it to the database yet. */
export function Connect({ missing }) {
    return (
        <Frame first="Reliez" second="votre base">
            <div className={`${door.guest} ${styles.connect}`}>
                <p>Le site montre une carte d’exemple. Pour gérer vos produits et recevoir des commandes, ajoutez chez votre hébergeur (Vercel, Settings, Environment Variables) les mêmes valeurs que dans votre projet « restaurant » :</p>
                <ul>{missing.map((name) => <li key={name}>{name}</li>)}</ul>
                <p>Relancez ensuite la mise en ligne, puis revenez ici.</p>
                <Link href="/" className="btn btn--creme">Voir le site</Link>
            </div>
        </Frame>
    );
}

/** First opening: the platform's administrator creates the café and its manager. */
export function Setup() {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(null);
    const submit = async (event) => {
        event.preventDefault();
        setBusy(true);
        setError(null);
        try {
            await api('/api/admin/setup', { method: 'POST', body: Object.fromEntries(new FormData(event.currentTarget)) });
            window.location.replace('/admin/produits');
        } catch (e) {
            setError(e.message);
            setBusy(false);
        }
    };
    return (
        <Frame first="Première" second="ouverture">
            <form className={`${door.form} ${styles.form}`} onSubmit={submit}>
                <p>Ce café n’est pas encore dans votre base de données. Créez-le avec le compte de son gérant.</p>
                <label><span>Nom du café</span><input name="cafe" required defaultValue="BROWSE" maxLength={80} /></label>
                <label><span>Nom du gérant</span><input name="name" required autoComplete="off" /></label>
                <label><span>E-mail du gérant</span><input name="email" type="email" required autoComplete="off" /></label>
                <label><span>Mot de passe du gérant (8 caractères minimum)</span><input name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
                {error && <p className={door.error} role="alert">{error}</p>}
                <button className="btn btn--creme" disabled={busy}>{busy ? 'Création…' : 'Créer le café'}</button>
            </form>
        </Frame>
    );
}

export function Refused({ message }) {
    return (
        <Frame first="Accès" second="impossible">
            <div className={door.guest}>
                <p>{message}</p>
                <button type="button" className="btn btn--creme" onClick={() => signOut({ redirectTo: '/admin/login' })}>Changer de compte</button>
            </div>
        </Frame>
    );
}
