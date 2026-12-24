'use client';
import { useEffect, useState } from 'react';

/** The current time, refreshed every 20 seconds: keeps "il y a 5 min" right. */
export function useNow() {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        const timer = setInterval(() => setNow(Date.now()), 20000);
        return () => clearInterval(timer);
    }, []);
    return now;
}
