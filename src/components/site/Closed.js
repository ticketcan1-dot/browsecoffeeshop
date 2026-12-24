import Logo from '@/components/brand/Logo';
import styles from './Closed.module.css';

/** Full page with the logo and one sentence: closed menu, unknown address, error. */
export default function Closed({ reason, children }) {
    return (
        <main className={styles.closed}>
            <Logo className={styles.logo} />
            <h1>{reason || 'La carte est momentanément indisponible.'}</h1>
            {children || <a href="/admin" className="btn btn--ligne">Espace responsable</a>}
        </main>
    );
}
