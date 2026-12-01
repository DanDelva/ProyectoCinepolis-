import { useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { getMovie } from '../data/movies';
import { CINEMAS, getCinema } from '../data/cinemas';
import { Poster } from '../components/movies/Poster';
import { FormatTag, RatingBadge } from '../components/movies/Badges';
import { DateStrip } from '../components/movies/DateStrip';
import { ShowtimeList } from '../components/movies/ShowtimeList';
import { CinemaBar } from '../components/cinema/CinemaPicker';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState, ErrorState, Skeleton, Badge } from '../components/ui/Misc';
import { RATINGS, LANGUAGES } from '../data/glossary';
import { duration, fromDayKey, releaseLabel, time12 } from '../lib/dates';
import { usePreferences } from '../store/preferences';
import { useAsync } from '../hooks/useAsync';
import { useNow } from '../hooks/useNow';
import { api } from '../services/api';
import { visibleDays } from '../services/showtimes';
import { useStartPurchase } from '../hooks/useStartPurchase';
import { isPurchasable } from '../domain/availability';
import { distanceKm, distanceLabel } from '../lib/geo';
import { downloadIcs } from '../lib/ics';
import { Icon } from '../components/ui/Icon';

export default function MovieDetail() {
  const { id } = useParams();
  const movie = getMovie(id);
  const { cinemaId, setCinema, recents, favorites, location } = usePreferences();
  const cinema = getCinema(cinemaId);
  const nowMs = useNow();
  const days = visibleDays();
  const [day, setDay] = useState(days[0]);
  const start = useStartPurchase();
  const all = useAsync(() => (movie && movie.status !== 'soon' ? api.listShowtimes({ movieId: movie.id }) : Promise.resolve([])), [movie?.id]);

  const dayShows = useMemo(() => {
    const ds = fromDayKey(day).toDateString();
    return (all.data ?? []).filter((s) => new Date(s.startsAt).toDateString() === ds);
  }, [all.data, day]);

  const here = dayShows.filter((s) => s.cinemaId === cinemaId);
  const counts = useMemo(() => {
    const out: Record<string, number> = {};
    for (const d of days) {
      const ds = fromDayKey(d).toDateString();
      out[d] = (all.data ?? []).filter((s) => s.cinemaId === cinemaId && new Date(s.startsAt).toDateString() === ds && isPurchasable(s, nowMs)).length;
    }
    return out;
  }, [all.data, days, cinemaId, nowMs]);

  const otherCinemas = useMemo(() => {
    const ids = [...new Set(dayShows.filter((s) => s.cinemaId !== cinemaId && isPurchasable(s, nowMs)).map((s) => s.cinemaId))];
    const ref = location ?? (cinema ? { lat: cinema.lat, lng: cinema.lng } : null);
    return ids
      .map((cid) => ({ c: getCinema(cid)!, next: dayShows.find((s) => s.cinemaId === cid && isPurchasable(s, nowMs))!, n: dayShows.filter((s) => s.cinemaId === cid && isPurchasable(s, nowMs)).length }))
      .sort((a, b) => {
        const pri = (x: string) => (favorites.includes(x) ? 0 : recents.includes(x) ? 1 : 2);
        if (ref) return distanceKm(ref, a.c) - distanceKm(ref, b.c);
        return pri(a.c.id) - pri(b.c.id) || a.c.name.localeCompare(b.c.name, 'es');
      })
      .slice(0, 6);
  }, [dayShows, cinemaId, nowMs, location, cinema, favorites, recents]);

  if (!movie) {
    return <div className="container-page py-16"><EmptyState title="No encontramos esta película" message="Puede que ya no esté en cartelera."><ButtonLink to="/cartelera">Ir a la cartelera</ButtonLink></EmptyState></div>;
  }
  const r = RATINGS[movie.rating];
  const availableHere = here.some((s) => isPurchasable(s, nowMs));

  return (
    <>
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10">
          <Poster movie={movie} wide showTitle={false} className="h-full w-full !aspect-auto opacity-70" />
          <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/80 to-ink-950/30" />
        </div>
        <div className="container-page grid gap-6 py-8 sm:grid-cols-[auto_1fr] sm:py-12">
          <Poster movie={movie} className="w-36 rounded-2xl shadow-[var(--shadow-pop)] ring-1 ring-white/10 sm:w-56" />
          <div className="max-w-2xl self-end">
            {movie.eventLabel && <Badge tone="club">{movie.eventLabel}</Badge>}
            <h1 className="mt-2 text-3xl font-extrabold leading-tight tracking-tight text-balance sm:text-5xl">{movie.title}</h1>
            <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm text-muted">
              <RatingBadge rating={movie.rating} withLabel />
              <span>{duration(movie.durationMin)}</span>
              <span>{movie.genres.join(', ')}</span>
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">{movie.formats.map((f) => <FormatTag key={f} format={f} />)}{movie.languages.map((l) => <Badge key={l}>{LANGUAGES[l].label}</Badge>)}</div>
            <p className="mt-4 text-[0.95rem] leading-relaxed text-fg/90">{movie.synopsis}</p>
            <dl className="mt-4 grid gap-1 text-sm">
              <div className="flex gap-2"><dt className="text-subtle">Dirección:</dt><dd>{movie.director}</dd></div>
              {movie.cast.length > 0 && <div className="flex gap-2"><dt className="text-subtle">Reparto:</dt><dd>{movie.cast.join(', ')}</dd></div>}
              <div className="flex gap-2"><dt className="text-subtle">Clasificación:</dt><dd>{r.label} — {r.description}</dd></div>
            </dl>
            <div className="mt-6 flex flex-wrap gap-3">
              {movie.status === 'soon' ? (
                <Button icon="calendar" onClick={() => downloadIcs({ title: `Estreno: ${movie.title}`, start: fromDayKey(movie.releaseDate), allDay: true })}>Agregar estreno a mi calendario</Button>
              ) : (
                <Button size="lg" icon="ticket" onClick={() => start.withMovie(movie.id)}>Comprar boletos</Button>
              )}
              <a href="#horarios" className="inline-flex h-13 min-h-[3.25rem] items-center gap-2 rounded-xl px-4 font-semibold text-brand-300 hover:bg-ink-800"><Icon name="clock" size={18} /> Ver horarios</a>
            </div>
          </div>
        </div>
      </section>

      <div className="container-page py-10" id="horarios">
        {movie.status === 'soon' ? (
          <EmptyState icon="calendar" title={`Estreno el ${releaseLabel(movie.releaseDate)}`} message="Los horarios se publican unos días antes del estreno. Agrega el estreno a tu calendario para no perdértelo." />
        ) : (
          <>
            <h2 className="text-2xl font-extrabold tracking-tight">Horarios</h2>
            <CinemaBar className="mt-4" />
            {cinema && (
              <>
                <div className="mt-5"><DateStrip days={days} value={day} onChange={setDay} nowMs={nowMs} counts={all.data ? counts : undefined} /></div>
                <div className="mt-5">
                  {all.error ? <ErrorState title="No pudimos cargar los horarios" message={all.error.message} onRetry={all.retry} /> :
                    all.loading ? <Skeleton className="h-32 rounded-2xl" /> :
                    here.length === 0 || !availableHere ? (
                      <div className="space-y-3">
                        <EmptyState icon="clock" title={here.length ? 'Las funciones de este día ya no están disponibles' : `No hay funciones en ${cinema.name} este día`}
                          message={otherCinemas.length ? 'Te mostramos otros cines con funciones disponibles o puedes elegir otra fecha.' : 'Prueba con otra fecha.'} />
                        {here.length > 0 && <ShowtimeList showtimes={here} nowMs={nowMs} onPick={start.withShowtime} />}
                      </div>
                    ) : (
                      <div className="surface p-4 sm:p-5"><ShowtimeList showtimes={here} nowMs={nowMs} onPick={start.withShowtime} /></div>
                    )}
                </div>
              </>
            )}
            {otherCinemas.length > 0 && (
              <section id="otros-cines" className="mt-8" aria-labelledby="oc">
                <h3 id="oc" className="text-lg font-bold">{cinema ? 'También en otros cines' : 'Cines con funciones'}</h3>
                <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {otherCinemas.map(({ c, next, n }) => (
                    <li key={c.id}>
                      <button type="button" onClick={() => { setCinema(c.id); document.getElementById('horarios')?.scrollIntoView({ behavior: 'smooth' }); }} className="surface flex w-full items-center gap-3 p-3.5 text-left hover:border-brand-400">
                        <Icon name="pin" className="shrink-0 text-brand-300" />
                        <span className="min-w-0 flex-1"><span className="block truncate font-semibold">{c.name}</span><span className="block text-xs text-muted">{c.city}{location ? ` · ${distanceLabel(distanceKm(location, c))}` : ''} · {n} {n === 1 ? 'función' : 'funciones'} · próxima {time12(new Date(next.startsAt))}</span></span>
                        <Icon name="chevron-right" className="text-subtle" />
                      </button>
                    </li>
                  ))}
                </ul>
                {CINEMAS.length > otherCinemas.length && <p className="mt-2 text-xs text-subtle">Mostramos hasta 6 cines {location ? 'más cercanos' : 'sugeridos'} con funciones este día.</p>}
              </section>
            )}
          </>
        )}
      </div>
    </>
  );
}
