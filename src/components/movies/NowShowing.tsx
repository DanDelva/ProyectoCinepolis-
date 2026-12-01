import { useMemo } from 'react';
import { useAsync } from '../../hooks/useAsync';
import { useNow } from '../../hooks/useNow';
import { api } from '../../services/api';
import { usePreferences } from '../../store/preferences';
import { getCinema } from '../../data/cinemas';
import { getMovie } from '../../data/movies';
import { showtimeAvailability } from '../../domain/availability';
import { FORMATS, LANGUAGES } from '../../data/glossary';
import { startsIn, time12 } from '../../lib/dates';
import { useStartPurchase } from '../../hooks/useStartPurchase';
import { Poster } from './Poster';
import { Icon } from '../ui/Icon';
import { cn } from '../../lib/format';

/**
 * "Ahora en tu cine": las próximas funciones comprables del cine elegido, con cuenta
 * regresiva y compra en un toque (lleva directo a Boletos con la función ya elegida).
 */
export function NowShowing() {
  const cinemaId = usePreferences((s) => s.cinemaId);
  const cinema = getCinema(cinemaId);
  const nowMs = useNow(30_000);
  const start = useStartPurchase();
  const data = useAsync(() => (cinemaId ? api.listShowtimes({ cinemaId }) : Promise.resolve([])), [cinemaId]);
  const next = useMemo(() => {
    const seen = new Set<string>();
    return (data.data ?? [])
      .filter((s) => { const a = showtimeAvailability(s, nowMs); return a.ok && a.msUntilStart < 4 * 3600_000; })
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .filter((s) => (seen.has(s.movieId) ? false : (seen.add(s.movieId), true)))
      .slice(0, 8);
  }, [data.data, nowMs]);

  if (!cinema || data.loading || next.length === 0) return null;
  return (
    <section className="container-page mt-10" aria-labelledby="now-h">
      <div className="flex items-end justify-between gap-3">
        <div className="min-w-0">
          <h2 id="now-h" className="flex items-center gap-2 text-xl font-extrabold tracking-tight">
            <span className="relative flex h-2.5 w-2.5" aria-hidden="true"><span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-bad-400 opacity-60" /><span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-bad-500" /></span>
            Ahora en {cinema.name}
          </h2>
          <p className="text-sm text-muted">Funciones de las próximas horas. Compra en un toque.</p>
        </div>
      </div>
      <ul className="scrollbar-none -mx-4 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {next.map((s) => {
          const m = getMovie(s.movieId)!;
          const a = showtimeAvailability(s, nowMs);
          const soon = a.ok && a.startingSoon;
          return (
            <li key={s.id} className="w-[15.5rem] shrink-0 snap-start">
              <button type="button" onClick={() => start.withShowtime(s)} className="surface group flex w-full items-center gap-3 p-2.5 text-left transition-colors hover:border-brand-400" aria-label={`Comprar ${m.title}, ${time12(new Date(s.startsAt))}, ${a.ok ? `empieza ${startsIn(a.msUntilStart)}` : ''}`}>
                <Poster movie={m} showTitle={false} className="w-14 shrink-0 rounded-lg" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-bold">{m.title}</span>
                  <span className="block text-lg font-extrabold tabular-nums">{time12(new Date(s.startsAt))}</span>
                  <span className={cn('block truncate text-[0.72rem] font-semibold', soon ? 'text-warn-400' : 'text-ok-400')}>{a.ok && `Empieza ${startsIn(a.msUntilStart)}`}</span>
                  <span className="block truncate text-[0.68rem] text-subtle">{FORMATS[s.format].label} · {LANGUAGES[s.language].label}</span>
                </span>
                <Icon name="arrow-right" size={18} className="shrink-0 text-brand-300 transition-transform group-hover:translate-x-0.5" />
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
