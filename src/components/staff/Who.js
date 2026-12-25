'use client';
import { signOut } from 'next-auth/react';
import { LogOut } from 'lucide-react';
import styles from './Who.module.css';

/** Who is signed in, and the way out: always at the top of the screen. */
export default function Who({ name, leaveTo }) {
    return (
        <div className={styles.who}>
            <p>{name}</p>
            <button type="button" onClick={() => signOut({ redirectTo: leaveTo })}><LogOut size={16} strokeWidth={2.2} aria-hidden="true" /> Se déconnecter</button>
        </div>
    );
}
