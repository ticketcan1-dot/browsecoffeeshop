'use client';

/** Calls the site's own API and returns its data; errors carry `status` (0 = no network) and `code`. */
export async function api(path, { method = 'GET', body, headers } = {}) {
    const form = typeof FormData !== 'undefined' && body instanceof FormData;
    let response;
    try {
        response = await fetch(path, {
            method,
            cache: 'no-store',
            headers: { ...(body && !form && { 'Content-Type': 'application/json' }), ...headers },
            body: form ? body : body && JSON.stringify(body),
        });
    } catch {
        throw Object.assign(new Error('Pas de connexion. Vérifiez le réseau, puis réessayez.'), { status: 0 });
    }
    const json = await response.json().catch(() => null);
    if (!json?.success) throw Object.assign(new Error(json?.error || 'Le serveur n’a pas répondu. Réessayez.'), { status: response.status, code: json?.code });
    return json.data;
}

/** Calls `check` every `delay()` ms while the page is visible, and at once when it comes back. */
export function whileVisible(check, delay) {
    let timer, closed = false;
    const run = async () => {
        clearTimeout(timer);
        if (!document.hidden) await check();
        if (closed) return;
        clearTimeout(timer);
        timer = setTimeout(run, delay());
    };
    const back = () => { if (!document.hidden) run(); };
    timer = setTimeout(run, delay());
    document.addEventListener('visibilitychange', back);
    return () => {
        closed = true;
        clearTimeout(timer);
        document.removeEventListener('visibilitychange', back);
    };
}
