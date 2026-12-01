import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CinemaBar } from '../components/cinema/CinemaPicker';
import { DateStrip } from '../components/movies/DateStrip';
import { ShowtimeList } from '../components/movies/ShowtimeList';
import { Poster } from '../components/movies/Poster';
import { RatingBadge } from '../components/movies/Badges';
import { EmptyState, ErrorState, Skeleton } from '../components/ui/Misc';
import { Button } from '../components/ui/Button';
import { usePreferences } from '../store/preferences';
import { useUi } from '../store/ui';
import { useAsync } from '../hooks/useAsync';
import { useNow } from '../hooks/useNow';
import { api } from '../services/api';
import { visibleDays } from '../services/showtimes';
import { getMovie } from '../data/movies';
import { getCinema } from '../data/cinemas';
import { duration, fromDayKey } from '../lib/dates';
import { isPurchasable } from '../domain/availability';
import { useStartPurchase } from '../hooks/useStartPurchase';
import { cn } from '../lib/format';
import type { Language, Showtime } from '../domain/types';
import { LANGUAGES } from '../data/glossary';

type Range = 'all' | 'manana' | 'tarde' | 'noche';
const RANGES: { id: Range; label: string; test: (h: number) => boolean }[] = [
  { id: 'all', label: 'Todo el día', test: () => true },
  { id: 'manana', label: 'Antes de las 2:00 p. m.', test: (h) => h < 14 },
  { id: 'tarde', label: '2:00 p. m. – 6:00 p. m.', test: (h) => h >= 14 && h < 18 },
  { id: 'noche', label: 'Después de las 6:00 p. m.', test: (h) => h >= 18 },
];

export default function Horarios() {
  const cinemaId = usePreferences((s) => s.cinemaId);
  const cinema = getCinema(cinemaId);
  const open = useUi((s) => s.openCinemaPicker);
  const nowMs = useNow();
  const days = visibleDays();
  const [day, setDay] = useState(days[0]);
  const [range, setRange] = useState<Range>('all');
  const [lang, setLang] = useState<Language | 'all'>('all');
  const start = useStartPurchase();
  const data = useAsync(() => (cinemaId ? api.listShowtimes({ cinemaId }) : Promise.resolve([] as Showtime[])), [cinemaId]);

  const byMovie = useMemo(() => {
    const ds = fromDayKey(day).toDateString();
    const r = RANGES.find((x) => x.id === range)!;
    const list = (data.data ?? []).filter((s) => new Date(s.startsAt).toDateString() === ds && r.test(new Date(s.startsAt).getHours()) && (lang === 'all' || s.language === lang));
    const m = new Map<string, Showtime[]>();
    for (const s of list) m.set(s.movieId, [...(m.get(s.movieId) ?? []), s]);
    // Primero las películas con funciones comprables; después las que ya no tienen.
    return [...m.entries()].sort(([, a], [, b]) => Number(b.some((s) => isPurchasable(s, nowMs))) - Number(a.some((s) => isPurchasable(s, nowMs))));
  }, [data.data, day, range, lang, nowMs]);

  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const d of days) {
      const ds = fromDayKey(d).toDateString();
      out[d] = (data.data ?? []).filter((s) => new Date(s.startsAt).toDateString() === ds && isPurchasable(s, nowMs)).length;
    }
    return out;
  }, [data.data, days, nowMs]);

  if (!cinema) {
    return (
      <div className="container-page py-8">
        <h1 className="text-3xl font-extrabold tracking-tight">Horarios</h1>
        <div className="mt-6"><CinemaBar /></div>
      </div>
    );
  }

  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Horarios</h1>
      <CinemaBar className="mt-4" />
      <div className="mt-5"><DateStrip days={days} value={day} onChange={setDay} nowMs={nowMs} counts={data.data ? counts : undefined} /></div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Filtrar por horario e idioma">
        {RANGES.map((r) => (
          <button key={r.id} type="button" aria-pressed={range === r.id} onClick={() => setRange(r.id)} className={cn('rounded-full border px-3.5 py-1.5 text-sm font-semibold', range === r.id ? 'border-brand-500 bg-brand-500/15 text-white' : 'border-line-strong text-muted hover:text-white')}>{r.label}</button>
        ))}
        <span className="mx-1 hidden w-px bg-line sm:block" />
        {(['all', 'ESP', 'SUB'] as const).map((l) => (
          <button key={l} type="button" aria-pressed={lang === l} onClick={() => setLang(l)} className={cn('rounded-full border px-3.5 py-1.5 text-sm font-semibold', lang === l ? 'border-brand-500 bg-brand-500/15 text-white' : 'border-line-strong text-muted hover:text-white')}>{l === 'all' ? 'Todos los idiomas' : LANGUAGES[l].label}</button>
        ))}
      </div>

      <div className="mt-6 space-y-4">
        {data.error ? <ErrorState title="No pudimos cargar los horarios" message={data.error.message} onRetry={data.retry} /> :
          data.loading ? Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-44 rounded-2xl" />) :
          byMovie.length === 0 ? (
            <EmptyState icon="clock" title="No hay funciones con estos filtros" message="Prueba otro horario, otra fecha u otro cine.">
              <Button variant="secondary" onClick={() => { setRange('all'); setLang('all'); }}>Quitar filtros</Button>
              <Button variant="ghost" onClick={() => open()}>Cambiar cine</Button>
            </EmptyState>
          ) : byMovie.map(([movieId, list]) => {
            const m = getMovie(movieId)!;
            const anyAvailable = list.some((s) => isPurchasable(s, nowMs));
            return (
              <article key={movieId} className="surface flex gap-4 p-4 sm:p-5 animate-fade-up">
                <Link to={`/pelicula/${m.id}`} className="w-20 shrink-0 sm:w-28"><Poster movie={m} showTitle={false} className="rounded-xl" /></Link>
                <div className="min-w-0 flex-1">
                  <h2 className="text-lg font-bold leading-tight"><Link to={`/pelicula/${m.id}`} className="hover:text-brand-300">{m.title}</Link></h2>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-muted"><RatingBadge rating={m.rating} withLabel /> · {duration(m.durationMin)} · {m.genres.join(', ')}</p>
                  <div className="mt-4">
                    {!anyAvailable && <p className="mb-2 text-sm text-warn-400">Ya no hay funciones disponibles de esta película para este día. <Link to={`/pelicula/${m.id}`} className="font-semibold underline">Ver otras fechas y cines</Link></p>}
                    <ShowtimeList showtimes={list} nowMs={nowMs} onPick={(s) => start.withShowtime(s)} />
                  </div>
                  <Link to={`/pelicula/${m.id}#otros-cines`} className="mt-3 inline-block text-sm font-semibold text-brand-300 hover:underline">Horarios en otros cines</Link>
                </div>
              </article>
            );
          })}
      </div>
    </div>
  );
}
