'use client';
import Image from 'next/image';
import Title from '@/components/brand/Title';
import Logo from '@/components/brand/Logo';
import NavLink from '@/components/site/NavLink';
import { useSite } from '@/components/site/Site';
import styles from './Visit.module.css';

export default function Visit() {
    const { cafe } = useSite().menu;
    const place = [cafe.address, cafe.city].filter(Boolean).join(', ');
    const instagram = cafe.instagram.replace(/^@|^https?:\/\/(www\.)?instagram\.com\//g, '').replace(/\/$/, '');
    return (
        <footer className={styles.visit}>
            <div className={styles.photo}><Image src="/brand/enseigne.webp" alt="Cinq boissons glacées sous l’enseigne BROWSE" fill sizes="(min-width: 900px) 50vw, 100vw" quality={86} style={{ objectFit: 'cover' }} /></div>
            <div className={styles.text}>
                <Title first="On vous" second="garde une place" />
                {(place || cafe.openingHours || cafe.phone || instagram) && (
                    <address className={styles.facts}>
                        {place && <a href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cafe.name} ${place}`)}`} target="_blank" rel="noreferrer">{place}</a>}
                        {cafe.openingHours && <p className={styles.hours}>{cafe.openingHours}</p>}
                        {cafe.phone && <a href={`tel:${cafe.phone.replace(/[^\d+]/g, '')}`}>{cafe.phone}</a>}
                        {instagram && <a href={`https://www.instagram.com/${instagram}`} target="_blank" rel="noreferrer">@{instagram}</a>}
                    </address>
                )}
                <NavLink href="/carte" className="btn btn--creme">Composer ma commande</NavLink>
                <div className={styles.end}>
                    <Logo className={styles.logo} />
                    <p><a href="/serveur">Espace serveur</a><a href="/admin">Espace responsable</a></p>
                </div>
            </div>
        </footer>
    );
}
