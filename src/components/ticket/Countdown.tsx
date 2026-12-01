import { useNow } from '../../hooks/useNow';
import { startsIn } from '../../lib/dates';
import { cn } from '../../lib/format';
import { Icon } from '../ui/Icon';

/** Cuenta regresiva hasta la función; cambia de tono cuando conviene salir. */
export function Countdown({ startsAt, durationMin, className }: { startsAt: string; durationMin: number; className?: string }) {
  const now = useNow(30_000);
  const start = new Date(startsAt).getTime();
  const end = start + durationMin * 60_000;
  const left = start - now;
  const text = now >= end ? 'Función terminada' : now >= start ? 'La función está en curso' : `Tu función empieza ${startsIn(left)}`;
  const urgent = left > 0 && left < 45 * 60_000;
  return (
    <p className={cn('inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-semibold', now >= end ? 'bg-ink-800 text-subtle' : urgent ? 'bg-warn-500/15 text-warn-400' : 'bg-ok-500/15 text-ok-400', className)} role="timer">
      <Icon name="clock" size={16} /> {text}{urgent && ' · llega 15 min antes'}
    </p>
  );
}

export function mapsUrl(name: string, address: string, city: string) {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`Cinépolis ${name}, ${address}, ${city}`)}`;
}
