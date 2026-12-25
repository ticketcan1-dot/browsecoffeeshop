'use client';
import { useState } from 'react';
import { ArrowLeft, QrCode } from 'lucide-react';
import { signInWithBadge, tryToSignIn } from '@/lib/badge-sign-in';
import { readBadge } from '@/lib/code-text';
import { useWedge } from '@/lib/use-wedge';
import Logo from '@/components/brand/Logo';
import Title from '@/components/brand/Title';
import BadgeScanner from './BadgeScanner';
import styles from './Door.module.css';

const Frame = ({ first, second, children }) => (
    <main className={styles.door}>
        <Logo className={styles.logo} />
        <Title as="h1" size="xl" first={first} second={second} className={styles.words} />
        {children}
    </main>
);

/** A customer scanned the code of a cart with their own phone: the waiters' names are not shown to them. */
export function Guest({ ticket }) {
    return (
        <Frame first="Ce code" second="est pour votre serveur">
            <div className={styles.guest}>
                <p>Montrez-lui simplement l’écran du client : il le scanne avec son téléphone, c’est commandé.</p>
                <a href="/panier" className="btn btn--creme">Voir mon panier</a>
            </div>
            <a className={styles.manager} href={`/serveur?equipe=1&c=${ticket}`}>Je fais partie de l’équipe</a>
        </Frame>
    );
}

/** The waiters' way in: choose one's name and type the code, or scan one's QR code. */
export default function Door({ team, ticket, manager, removed }) {
    const [who, setWho] = useState(null);
    const [pin, setPin] = useState('');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState(removed || null);
    const [camera, setCamera] = useState(false);
    const inside = `/serveur${ticket ? `?c=${ticket}` : ''}`;
    const asManager = `/serveur?gerant=1${ticket ? `&c=${ticket}` : ''}`;

    const enter = () => window.location.replace(asManager); // a waiter lands there too, the page knows who came in
    const withCard = async (code) => {
        const problem = await signInWithBadge(code, 'staff');
        if (!problem) enter();
        return problem;
    };
    useWedge(async (code) => setError(await withCard(code)), readBadge);

    const connect = async (typed) => {
        if (busy) return;
        setBusy(true);
        setError(null);
        const problem = await tryToSignIn('staff', { member: who.id, pin: typed }, 'Ce n’est pas le bon code. Réessayez.');
        if (!problem) return window.location.replace(inside);
        setPin('');
        setError(problem);
        setBusy(false);
    };
    const type = (value) => {
        const digits = value.replace(/\D/g, '').slice(0, 6);
        setPin(digits);
        if (digits.length === 6) connect(digits);
    };
    const choose = (member) => { setWho(member); setPin(''); setError(null); };

    return (
        <Frame first={who ? 'Bonjour' : 'Espace'} second={who ? who.name : 'serveur'}>
            {who ? (
                <form className={styles.form} onSubmit={(e) => { e.preventDefault(); if (pin.length === 6) connect(pin); }}>
                    <label>
                        <span>Votre code à 6 chiffres</span>
                        <input key={who.id} className={styles.pin} value={pin} onChange={(e) => type(e.target.value)} inputMode="numeric" autoComplete="off" autoFocus placeholder="••••••" readOnly={busy} />
                    </label>
                    {error && <p className={styles.error} role="alert">{error}</p>}
                    <div className={styles.row}>
                        <button className="btn btn--creme" disabled={busy || pin.length !== 6}>{busy ? 'Connexion…' : 'Se connecter'}</button>
                        <button type="button" className="btn btn--nu" onClick={() => choose(null)}><ArrowLeft size={20} aria-hidden="true" /> Changer de nom</button>
                    </div>
                </form>
            ) : (
                <div className={styles.form}>
                    {error && <p className={styles.error} role="alert">{error}</p>}
                    {team.length > 0 ? (
                        <>
                            <p id="who">Choisissez votre nom, ou scannez le QR code donné par le responsable.</p>
                            <ul className={styles.team} aria-labelledby="who">
                                {team.map((m) => <li key={m.id}><button type="button" onClick={() => choose(m)}><span aria-hidden="true">{m.name.slice(0, 1).toUpperCase()}</span>{m.name}</button></li>)}
                            </ul>
                        </>
                    ) : <p>Aucun serveur pour l’instant. Le responsable ajoute son équipe dans « Salle ».</p>}
                    <button type="button" className="btn btn--creme" onClick={() => setCamera(true)}><QrCode size={21} aria-hidden="true" /> Scanner mon QR code</button>
                </div>
            )}
            {manager
                ? <a className={styles.manager} href={asManager}>Continuer en tant que responsable</a>
                : <a className={styles.manager} href={`/admin/login?next=${encodeURIComponent(asManager)}`}>Je suis responsable</a>}
            {camera && <BadgeScanner onCode={withCard} onClose={() => setCamera(false)} />}
        </Frame>
    );
}
