import { useEffect, useState } from 'react';
import { nowMs } from '../lib/clock';

/** Hora actual que se refresca periódicamente para revalidar disponibilidad. */
export function useNow(intervalMs = 15_000): number {
  const [t, setT] = useState(nowMs);
  useEffect(() => {
    const id = window.setInterval(() => setT(nowMs()), intervalMs);
    const onFocus = () => setT(nowMs());
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
    };
  }, [intervalMs]);
  return t;
}
