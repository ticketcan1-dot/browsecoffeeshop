import styles from './Title.module.css';

/** A title in the two voices of the BROWSE posters: heavy capitals, then a light slanted line. */
export default function Title({ as: Tag = 'h2', first, second, size = 'l', className = '', id }) {
    return (
        <Tag id={id} className={`${styles.title} ${styles[size]} ${className}`}>
            <span className={styles.first}>{first}</span>
            {second && <> <span className={styles.second}>{second}</span></>}
        </Tag>
    );
}
