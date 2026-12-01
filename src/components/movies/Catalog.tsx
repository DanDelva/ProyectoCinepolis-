import { useMemo, useState } from 'react';
import type { Format, Language, Movie, MovieStatus, Rating } from '../../domain/types';
import { activeFilterCount, allGenres, EMPTY_FILTERS, filterMovies, purchasableFor, type CatalogFilters } from '../../domain/catalog';
import { MovieCard, MovieCardSkeleton } from './MovieCard';
import { Badge, EmptyState, ErrorState, InfoTip, Segmented } from '../ui/Misc';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Dialog } from '../ui/Dialog';
import { FORMATS, LANGUAGES, RATINGS } from '../../data/glossary';
import { cn } from '../../lib/format';
import { useAsync } from '../../hooks/useAsync';
import { api } from '../../services/api';
import { usePreferences } from '../../store/preferences';
import { getCinema } from '../../data/cinemas';
import { useNow } from '../../hooks/useNow';
import { DateStrip } from './DateStrip';
import { visibleDays } from '../../services/showtimes';
import { chipDate, fromDayKey, time12 } from '../../lib/dates';
import { useUi } from '../../store/ui';

type FilterKey = 'genres' | 'ratings' | 'languages' | 'formats';

function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} title={title}
      className={cn('rounded-full border px-3.5 py-2 text-sm font-semibold transition-colors', active ? 'border-brand-500 bg-brand-500/15 text-white' : 'border-line-strong text-muted hover:border-brand-400/60 hover:text-white')}>
      {active && <Icon name="check" size={14} className="-ml-1 mr-1 inline" />}{children}
    </button>
  );
}

/**
 * Cartelera organizada (Obs. 3): pestañas por tipo de contenido, búsqueda, filtros
 * explicados, fechas en español y — si hay cine — sólo lo que se puede comprar ese día.
 */
export function Catalog({ heading = 'Cartelera', initialTab = 'now' }: { heading?: string; initialTab?: MovieStatus }) {
  const [tab, setTab] = useState<MovieStatus>(initialTab);
  const [f, setF] = useState<CatalogFilters>(EMPTY_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const cinemaId = usePreferences((s) => s.cinemaId);
  const cinema = getCinema(cinemaId);
  const openPicker = useUi((s) => s.openCinemaPicker);
  const nowMs = useNow();
  const days = visibleDays();
  const [day, setDay] = useState(days[0]);

  const movies = useAsync(() => api.listMovies(), []);
  const showtimes = useAsync(() => (cinemaId ? api.listShowtimes({ cinemaId }) : Promise.resolve([])), [cinemaId]);

  const toggle = <K extends FilterKey>(key: K, v: CatalogFilters[K][number]) =>
    setF((p) => ({ ...p, [key]: (p[key] as string[]).includes(v as string) ? (p[key] as string[]).filter((x) => x !== v) : [...(p[key] as string[]), v] }));

  const list = useMemo(() => {
    if (!movies.data) return [];
    let l = filterMovies(movies.data, tab, f);
    if (cinema && tab !== 'soon' && showtimes.data) {
      const dayShows = showtimes.data.filter((s) => s.startsAt && new Date(s.startsAt).toDateString() === fromDayKey(day).toDateString());
      l = l.filter((m) => purchasableFor(m.id, dayShows, nowMs, f).length > 0);
    }
    return l;
  }, [movies.data, tab, f, cinema, showtimes.data, day, nowMs]);

  const nextShowFor = (m: Movie): string | null => {
    if (!cinema || !showtimes.data) return null;
    const dayShows = showtimes.data.filter((s) => new Date(s.startsAt).toDateString() === fromDayKey(day).toDateString());
    const next = purchasableFor(m.id, dayShows, nowMs, f)[0];
    return next ? `${chipDate(fromDayKey(day), new Date(nowMs))}, ${time12(new Date(next.startsAt))}` : null;
  };

  const dayCounts = useMemo(() => {
    if (!showtimes.data) return undefined;
    const out: Record<string, number> = {};
    for (const d of days) {
      const ds = fromDayKey(d).toDateString();
      out[d] = showtimes.data.filter((s) => new Date(s.startsAt).toDateString() === ds && purchasableFor(s.movieId, [s], nowMs, f).length > 0).length;
    }
    return out;
  }, [showtimes.data, days, nowMs, f]);

  const counts = useMemo(() => {
    const all = movies.data ?? [];
    return { now: filterMovies(all, 'now', EMPTY_FILTERS).length, soon: filterMovies(all, 'soon', EMPTY_FILTERS).length, special: filterMovies(all, 'special', EMPTY_FILTERS).length };
  }, [movies.data]);

  const genres = allGenres((movies.data ?? []).filter((m) => m.status === tab));
  const nActive = activeFilterCount(f);

  const FilterGroups = (
    <div className="space-y-5">
      <fieldset>
        <legend className="label">Género</legend>
        <div className="flex flex-wrap gap-2">{genres.map((g) => <Chip key={g} active={f.genres.includes(g)} onClick={() => toggle('genres', g)}>{g}</Chip>)}</div>
      </fieldset>
      <fieldset>
        <legend className="label flex items-center gap-1">Clasificación <InfoTip label="¿Qué significa cada clasificación?">{(Object.keys(RATINGS) as Rating[]).map((r) => <span key={r} className="block"><strong>{RATINGS[r].label}:</strong> {RATINGS[r].short}</span>)}</InfoTip></legend>
        <div className="flex flex-wrap gap-2">
          {(['AA', 'A', 'B', 'B15', 'C'] as Rating[]).map((r) => <Chip key={r} active={f.ratings.includes(r)} onClick={() => toggle('ratings', r)} title={RATINGS[r].description}>{r} · {RATINGS[r].short}</Chip>)}
        </div>
      </fieldset>
      <fieldset>
        <legend className="label">Idioma</legend>
        <div className="flex flex-wrap gap-2">{(Object.keys(LANGUAGES) as Language[]).map((l) => <Chip key={l} active={f.languages.includes(l)} onClick={() => toggle('languages', l)} title={LANGUAGES[l].description}>{LANGUAGES[l].label}</Chip>)}</div>
      </fieldset>
      <fieldset>
        <legend className="label flex items-center gap-1">Formato <InfoTip label="¿Qué es cada formato?">{(Object.keys(FORMATS) as Format[]).map((x) => <span key={x} className="block"><strong>{FORMATS[x].label}:</strong> {FORMATS[x].description}</span>)}</InfoTip></legend>
        <div className="flex flex-wrap gap-2">{(Object.keys(FORMATS) as Format[]).map((x) => <Chip key={x} active={f.formats.includes(x)} onClick={() => toggle('formats', x)} title={FORMATS[x].description}>{FORMATS[x].label}</Chip>)}</div>
      </fieldset>
    </div>
  );

  return (
    <section aria-labelledby="catalog-title">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="catalog-title" className="text-2xl font-extrabold tracking-tight sm:text-3xl">{heading}</h2>
          <p className="mt-1 text-sm text-muted">
            {cinema && tab !== 'soon' ? <>Funciones disponibles en <strong className="text-fg">{cinema.name}</strong>.</> : tab === 'soon' ? 'Estrenos de las próximas semanas.' : 'Elige un cine para ver sólo lo que puedes comprar hoy.'}
          </p>
        </div>
        <Segmented<MovieStatus> label="Tipo de cartelera" value={tab} onChange={(v) => { setTab(v); setF((p) => ({ ...p, genres: [] })); }}
          options={[{ value: 'now', label: 'En cartelera', count: counts.now }, { value: 'soon', label: 'Próximamente', count: counts.soon }, { value: 'special', label: 'Eventos especiales', count: counts.special }]} />
      </div>

      {cinema && tab !== 'soon' && (
        <div className="mt-5"><DateStrip days={days} value={day} onChange={setDay} nowMs={nowMs} counts={dayCounts} label="Fecha de la función" /></div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-0 flex-1 basis-56">
          <span className="sr-only">Buscar en la cartelera</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
          <input type="search" value={f.q} onChange={(e) => setF((p) => ({ ...p, q: e.target.value }))} placeholder="Buscar por nombre, género o actor" className="field h-11 py-0 pl-11" />
        </label>
        <Button variant="secondary" icon="filter" onClick={() => setFiltersOpen(true)} aria-label={`Filtros${nActive ? `, ${nActive} activos` : ''}`}>
          Filtros {nActive > 0 && <Badge tone="brand">{nActive}</Badge>}
        </Button>
        {!cinema && tab !== 'soon' && <Button variant="ghost" icon="pin" onClick={() => openPicker()}>Elegir cine</Button>}
      </div>

      {nActive > 0 && (
        <div className="mt-3 flex flex-wrap items-center gap-2" aria-label="Filtros activos">
          {(['genres', 'ratings', 'languages', 'formats'] as FilterKey[]).flatMap((k) => (f[k] as string[]).map((v) => (
            <button key={`${k}-${v}`} type="button" onClick={() => toggle(k, v as never)} className="flex items-center gap-1 rounded-full bg-ink-800 px-3 py-1 text-xs font-semibold text-fg hover:bg-ink-700" aria-label={`Quitar filtro ${v}`}>
              {k === 'languages' ? LANGUAGES[v as Language].label : k === 'formats' ? FORMATS[v as Format].label : v} <Icon name="x" size={12} />
            </button>
          )))}
          <button type="button" onClick={() => setF((p) => ({ ...EMPTY_FILTERS, q: p.q }))} className="text-xs font-semibold text-brand-300 hover:underline">Limpiar filtros</button>
        </div>
      )}

      <p className="sr-only" aria-live="polite">{movies.loading ? 'Cargando cartelera' : `${list.length} ${list.length === 1 ? 'película' : 'películas'}`}</p>

      <div className="mt-6">
        {movies.error ? (
          <ErrorState title="No pudimos cargar la cartelera" message={movies.error.message} onRetry={movies.retry} />
        ) : movies.loading || (cinema && showtimes.loading) ? (
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">{Array.from({ length: 10 }, (_, i) => <MovieCardSkeleton key={i} />)}</div>
        ) : showtimes.error ? (
          <ErrorState title="No pudimos cargar los horarios" message={showtimes.error.message} onRetry={showtimes.retry} />
        ) : list.length === 0 ? (
          <EmptyState icon="search" title={f.q || nActive ? 'Ninguna película coincide con tu búsqueda' : 'No hay funciones disponibles para esta fecha'}
            message={f.q || nActive ? 'Prueba con menos filtros o con otro término.' : 'Elige otra fecha o cambia de cine.'}>
            {(f.q || nActive > 0) && <Button variant="secondary" onClick={() => setF(EMPTY_FILTERS)}>Limpiar búsqueda y filtros</Button>}
            {cinema && <Button variant="ghost" onClick={() => openPicker()}>Cambiar cine</Button>}
          </EmptyState>
        ) : (
          <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">
            {list.map((m, i) => (
              <li key={m.id} className="animate-fade-up" style={{ animationDelay: `${Math.min(i, 10) * 30}ms` }}>
                <MovieCard movie={m} nextShow={nextShowFor(m)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      <Dialog open={filtersOpen} onClose={() => setFiltersOpen(false)} title="Filtros" description="Combina filtros para encontrar tu película."
        footer={<div className="flex gap-2"><Button variant="secondary" onClick={() => setF((p) => ({ ...EMPTY_FILTERS, q: p.q }))}>Limpiar</Button><Button block onClick={() => setFiltersOpen(false)}>Ver {list.length} {list.length === 1 ? 'resultado' : 'resultados'}</Button></div>}>
        {FilterGroups}
      </Dialog>
    </section>
  );
}
