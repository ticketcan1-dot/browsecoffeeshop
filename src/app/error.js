'use client';
import { useEffect } from 'react';
import Closed from '@/components/site/Closed';

export default function ErrorPage({ error }) {
    useEffect(() => console.error(error), [error]);
    return (
        <Closed reason="Le service ne répond pas. Réessayez dans un instant.">
            <button type="button" className="btn btn--creme" onClick={() => window.location.reload()}>Réessayer</button>
        </Closed>
    );
}
