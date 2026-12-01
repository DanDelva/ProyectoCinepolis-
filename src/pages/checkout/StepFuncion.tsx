import { useEffect, useMemo, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useCheckout } from '../../store/checkout';
import { usePreferences } from '../../store/preferences';
import { useUi } from '../../store/ui';
import { getMovie } from '../../data/movies';
import { getCinema } from '../../data/cinemas';
import { useAsync } from '../../hooks/useAsync';
import { useNow } from '../../hooks/useNow';
import { api } from '../../services/api';
import { visibleDays } from '../../services/showtimes';
import { dayKey, fromDayKey, chipDate, time12, duration } from '../../lib/dates';
import { isPurchasable } from '../../domain/availability';
import { DateStrip } from '../../components/movies/DateStrip';
import { ShowtimeList } from '../../components/movies/ShowtimeList';
import { Poster } from '../../components/movies/Poster';
import { RatingBadge } from '../../components/movies/Badges';
import { Button } from '../../components/ui/Button';
import { EmptyState, ErrorState, Skeleton } from '../../components/ui/Misc';
import { Icon } from '../../components/ui/Icon';
import { useFlowAction } from '../../components/checkout/FlowAction';
import type { Movie, Showtime } from '../../domain/types';

/** Paso 2. Cine, fecha y horario en una sola pantalla. */
export default function StepFuncion() {
  const movie = getMovie(useCheckout((s) => s.movieId) ?? undefined);
  if (!movie) return <Navigate to="/comprar/pelicula" replace />;
  return <StepFuncionInner movie={movie} />;
}

function StepFuncionInner({ movie }: { movie: Movie }) {
  const nav = useNavigate();
  const c = useCheckout();
  const { cinemaId, setCinema } = usePreferences();
  const openPicker = useUi((s) => s.openCinemaPicker);
  const nowMs = useNow(10_000);
  const days = visibleDays();
  const [day, setDay] = useState(() => (c.showtime ? dayKey(new Date(c.showtime.startsAt)) : days[0]));
  const cinema = getCinema(cinemaId);

  useEffect(() => {
    if (c.showtime && c.showtime.cinemaId !== cinemaId && !cinemaId) setCinema(c.showtime.cinemaId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const all = useAsync(() => api.listShowtimes({ movieId: movie.id }), [movie.id]);
  const atCinema = useMemo(() => (all.data ?? []).filter((s) => s.cinemaId === cinemaId), [all.data, cinemaId]);
  const dayShows = atCinema.filter((s) => dayKey(new Date(s.startsAt)) === day);
  const anyToday = dayShows.some((s) => isPurchasable(s, nowMs));
  const counts = useMemo(() => Object.fromEntries(days.map((d) => [d, atCinema.filter((s) => dayKey(new Date(s.startsAt)) === d && isPurchasable(s, nowMs)).length])), [atCinema, days, nowMs]);
  const nextDay = days.find((d) => d > day && counts[d] > 0);
  const others = useMemo(() => {
    const m = new Map<string, Showtime>();
    for (const s of all.data ?? []) if (s.cinemaId !== cinemaId && dayKey(new Date(s.startsAt)) === day && isPurchasable(s, nowMs) && !m.has(s.cinemaId)) m.set(s.cinemaId, s);
    const pri = (id: string) => (getCinema(id)?.city === cinema?.city ? 0 : 1);
    return [...m.values()].sort((a, b) => pri(a.cinemaId) - pri(b.cinemaId)).slice(0, 4);
  }, [all.data, cinemaId, day, nowMs, cinema?.city]);

  const pick = (s: Showtime) => {
    c.setShowtime(s);
    nav('/comprar/boletos');
  };

  const selectedOk = c.showtime && c.showtime.movieId === movie.id && isPurchasable(c.showtime, nowMs);
  useFlowAction({
    label: 'Continuar a boletos',
    disabled: !selectedOk,
    hint: selectedOk ? null : 'Elige un horario disponible para continuar.',
    onClick: () => nav('/comprar/boletos'),
  });

  return (
    <section aria-labelledby="h-fun" className="space-y-5">
      <div className="surface flex items-center gap-3 p-3">
        <Poster movie={movie} showTitle={false} className="w-12 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-subtle">Película</p>
          <p className="truncate font-bold">{movie.title}</p>
          <p className="flex items-center gap-2 text-xs text-muted"><RatingBadge rating={movie.rating} /> {duration(movie.durationMin)}</p>
        </div>
        <Button variant="ghost" size="sm" onClick={() => nav('/comprar/pelicula')}>Cambiar</Button>
      </div>

      <h1 id="h-fun" className="text-2xl font-extrabold tracking-tight">Elige cine, fecha y horario</h1>

      <div className="surface flex items-center gap-3 p-3 pl-4">
        <Icon name="pin" className="shrink-0 text-brand-300" />
        <div className="min-w-0 flex-1">
          <p className="text-xs text-subtle">Cine</p>
          <p className="truncate font-bold">{cinema ? cinema.name : 'Aún no eliges cine'}</p>
        </div>
        <Button variant={cinema ? 'secondary' : 'primary'} size="sm" onClick={() => openPicker({ reason: `Elige dónde quieres ver «${movie.title}».` })}>{cinema ? 'Cambiar cine' : 'Elegir cine'}</Button>
      </div>

      {!cinema ? (
        <EmptyState icon="pin" title="Elige un cine para ver horarios" message="Te mostraremos sólo funciones que todavía puedes comprar.">
          <Button icon="search" onClick={() => openPicker({ reason: `Elige dónde quieres ver «${movie.title}».` })}>Elegir cine</Button>
        </EmptyState>
      ) : all.error ? (
        <ErrorState title="No pudimos cargar los horarios" message={all.error.message} onRetry={all.retry} />
      ) : (
        <>
          <DateStrip days={days} value={day} onChange={setDay} nowMs={nowMs} counts={all.data ? counts : undefined} />
          <p className="text-sm font-semibold text-muted">{chipDate(fromDayKey(day), new Date(nowMs))}</p>
          {all.loading ? (
            <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">{Array.from({ length: 6 }, (_, i) => <Skeleton key={i} className="h-16 rounded-2xl" />)}</div>
          ) : !anyToday ? (
            <div className="space-y-4">
              <EmptyState icon="clock"
                title={dayShows.length ? 'Ya no quedan funciones disponibles este día' : `No hay funciones de esta película en ${cinema.name} este día`}
                message={nextDay ? `La siguiente fecha con funciones es ${chipDate(fromDayKey(nextDay), new Date(nowMs))}.` : 'Prueba con otro cine.'}>
                {nextDay && <Button onClick={() => setDay(nextDay)}>Ver {chipDate(fromDayKey(nextDay), new Date(nowMs))}</Button>}
              </EmptyState>
              {dayShows.length > 0 && <ShowtimeList showtimes={dayShows} nowMs={nowMs} onPick={pick} />}
            </div>
          ) : (
            <div className="surface p-4 sm:p-5">
              <ShowtimeList showtimes={dayShows} nowMs={nowMs} onPick={pick} selectedId={c.showtime?.id} />
            </div>
          )}
          {others.length > 0 && (
            <div>
              <h2 className="text-sm font-bold text-muted">{anyToday ? 'También disponible en' : 'Funciones disponibles en otros cines'}</h2>
              <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                {others.map((s) => (
                  <li key={s.cinemaId}>
                    <button type="button" onClick={() => setCinema(s.cinemaId)} className="surface flex w-full items-center gap-3 p-3 text-left hover:border-brand-400">
                      <Icon name="pin" size={18} className="text-brand-300" />
                      <span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{getCinema(s.cinemaId)?.name}</span><span className="block text-xs text-muted">{getCinema(s.cinemaId)?.city} · desde {time12(new Date(s.startsAt))}</span></span>
                      <Icon name="chevron-right" size={18} className="text-subtle" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
