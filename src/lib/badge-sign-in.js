'use client';
import { signIn } from 'next-auth/react';
import { readBadge } from '@/lib/code-text';

export const BADGE_PROBLEMS = {
    access: 'Ce code n’est plus valable. Demandez le nouveau au responsable.',
    locked: 'Trop d’essais. Attendez quelques minutes, ou scannez votre QR code.',
    staff: 'Ce code est celui d’un serveur : il ouvre l’espace serveur, pas celui-ci.',
    pending: 'Votre compte est en cours de validation.',
    rejected: 'Votre demande de compte a été refusée.',
    suspended: 'Votre compte est suspendu. Contactez l’administrateur.',
};

/** Signs in with one of the ways of auth.js. Returns null when it worked, or what to tell the person. */
export async function tryToSignIn(way, data, otherwise = BADGE_PROBLEMS.access) {
    const result = await signIn(way, { ...data, redirect: false }).catch(() => null);
    if (result?.ok && !result.error) return null;
    if (!result) return 'Pas de connexion. Réessayez.';
    return result.code === 'access' ? otherwise : BADGE_PROBLEMS[result.code] || otherwise;
}

export const signInWithBadge = (code, space) => tryToSignIn('badge', { code: readBadge(code) || '', space });
