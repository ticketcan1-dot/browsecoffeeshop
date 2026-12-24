'use client';
import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/client';

const cache = new Map();

/** A list from the API: shown at once when already known, then refreshed. */
export function useData(path) {
    const [state, setState] = useState(() => ({ data: cache.get(path), error: null }));
    const load = useCallback(async () => {
        try {
            const data = await api(path);
            cache.set(path, data);
            setState({ data, error: null });
        } catch (error) {
            setState((s) => ({ ...s, error: error.message }));
        }
    }, [path]);
    useEffect(() => { load(); }, [load]);
    const set = useCallback((change) => setState((s) => {
        const data = change(s.data);
        cache.set(path, data);
        return { ...s, data };
    }), [path]);
    return { ...state, load, set };
}
