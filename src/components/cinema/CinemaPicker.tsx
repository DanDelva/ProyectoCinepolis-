import { useMemo, useState } from 'react';
import { CINEMAS, getCinema } from '../../data/cinemas';
import { usePreferences } from '../../store/preferences';
import { useUi } from '../../store/ui';
import { useCheckout } from '../../store/checkout';
import { getMovie } from '../../data/movies';
import { distanceKm, distanceLabel } from '../../lib/geo';
import { cn, normalize } from '../../lib/format';
import { Dialog } from '../ui/Dialog';
import { Button } from '../ui/Button';
import { Icon } from '../ui/Icon';
import { Notice } from '../ui/Misc';
import { toast } from '../../store/toasts';
import type { Cinema } from '../../domain/types';

type Tab = 'sugeridos' | 'favoritos' | 'todos';

/**
 * Selector de cine. Corrige H-03 y la Obs. de la lista alfabética enorme:
 *  - un solo cine activo (se reemplaza, no se acumula);
 *  - elegir un cine NUNCA borra la compra en curso;
 *  - sugiere recientes, favoritos y cercanos (sólo con permiso);
 *  - búsqueda sin acentos por nombre, ciudad o estado.
 */
export function CinemaPicker() {
  const { cinemaPicker, closeCinemaPicker } = useUi();
  const { cinemaId, favorites, recents, location, setCinema, toggleFavorite, setLocation } = usePreferences();
  const cartShowtime = useCheckout((s) => s.showtime);
  const [q, setQ] = useState('');
  const [tab, setTab] = useState<Tab>('sugeridos');
  const [geo, setGeo] = useState<'idle' | 'loading' | 'denied' | 'error'>('idle');

  const withDistance = (c: Cinema) => (location ? distanceKm(location, c) : null);

  const results = useMemo(() => {
    const nq = normalize(q);
    let list = CINEMAS.filter((c) => !nq || normalize(`${c.name} ${c.city} ${c.state}`).includes(nq));
    if (location) list = [...list].sort((a, b) => distanceKm(location, a) - distanceKm(location, b));
    return list;
  }, [q, location]);

  const grouped = useMemo(() => {
    const m = new Map<string, Cinema[]>();
    for (const c of results) m.set(c.city, [...(m.get(c.city) ?? []), c]);
    return [...m.entries()].sort(([a], [b]) => a.localeCompare(b, 'es'));
  }, [results]);

  const requestLocation = () => {
    if (!('geolocation' in navigator)) { setGeo('error'); return; }
    setGeo('loading');
    navigator.geolocation.getCurrentPosition(
      (p) => { setLocation({ lat: p.coords.latitude, lng: p.coords.longitude }); setGeo('idle'); setTab('todos'); },
      (err) => setGeo(err.code === err.PERMISSION_DENIED ? 'denied' : 'error'),
      { timeout: 10_000, maximumAge: 600_000 },
    );
  };

  const choose = (id: string) => {
    const prev = cinemaId;
    setCinema(id);
    cinemaPicker.onPicked?.(id);
    closeCinemaPicker();
    setQ('');
    const c = getCinema(id)!;
    if (cartShowtime && cartShowtime.cinemaId !== id) {
      const m = getMovie(cartShowtime.movieId);
      toast({ tone: 'info', title: `Ahora ves la cartelera de ${c.name}`, body: `Tu compra en curso de «${m?.title}» en ${getCinema(cartShowtime.cinemaId)?.name} se conserva en el carrito.` });
    }
    void prev;
  };

  const suggested = [...new Set([...recents, ...favorites])].map(getCinema).filter(Boolean) as Cinema[];
  const favList = favorites.map(getCinema).filter(Boolean) as Cinema[];

  const Row = ({ c }: { c: Cinema }) => {
    const d = withDistance(c);
    const active = c.id === cinemaId;
    const fav = favorites.includes(c.id);
    return (
      <li className={cn('flex items-center gap-2 rounded-2xl border p-1 transition-colors', active ? 'border-brand-500 bg-brand-500/10' : 'border-transparent hover:bg-ink-800')}>
        <button type="button" onClick={() => choose(c.id)} className="flex min-w-0 flex-1 items-start gap-3 rounded-xl p-2.5 text-left" aria-current={active ? 'true' : undefined}>
          <span className={cn('mt-0.5 grid h-9 w-9 shrink-0 place-items-center rounded-xl', active ? 'bg-brand-500 text-white' : 'bg-ink-800 text-brand-300')}>
            <Icon name={active ? 'check' : 'pin'} size={18} />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-x-2 font-semibold">
              {c.name}
              {active && <span className="text-xs font-semibold text-brand-300">Cine actual</span>}
            </span>
            <span className="block truncate text-[0.8rem] text-muted">{c.address} · {c.city}</span>
            <span className="mt-0.5 flex flex-wrap gap-x-2 text-[0.72rem] text-subtle">
              {d !== null && <span className="font-semibold text-fg">{distanceLabel(d)}</span>}
              <span>{c.formats.map((f) => (f === 'MACRO_XE' ? 'Macro XE' : f)).join(' · ')}</span>
              {c.roomTypes.includes('VIP') && <span>· VIP</span>}
            </span>
          </span>
        </button>
        <button
          type="button"
          onClick={() => toggleFavorite(c.id)}
          aria-pressed={fav}
          aria-label={fav ? `Quitar ${c.name} de favoritos` : `Agregar ${c.name} a favoritos`}
          className={cn('mr-1 grid h-10 w-10 place-items-center rounded-xl transition-colors hover:bg-ink-700', fav ? 'text-club-400' : 'text-subtle')}
        >
          <Icon name="heart" filled={fav} size={20} />
        </button>
      </li>
    );
  };

  const searching = q.trim().length > 0;

  return (
    <Dialog
      open={cinemaPicker.open}
      onClose={() => { closeCinemaPicker(); setQ(''); }}
      title="Elige tu cine"
      description={cinemaPicker.reason ?? 'Verás la cartelera y los horarios de ese cine. Puedes cambiarlo cuando quieras.'}
      size="md"
    >
      <div className="sticky top-0 z-10 -mx-1 bg-ink-900 px-1 pb-3">
        <label className="relative block">
          <span className="sr-only">Buscar cine por nombre, ciudad o estado</span>
          <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Busca por cine, ciudad o estado"
            className="field pl-11"
            type="search"
            enterKeyHint="search"
          />
        </label>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          {!searching && (['sugeridos', 'favoritos', 'todos'] as Tab[]).map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setTab(t)}
              aria-pressed={tab === t}
              className={cn('rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors', tab === t ? 'border-brand-500 bg-brand-500 text-white' : 'border-line-strong text-muted hover:text-white')}
            >
              {t === 'sugeridos' ? 'Recientes' : t === 'favoritos' ? `Favoritos${favorites.length ? ` (${favorites.length})` : ''}` : 'Todos'}
            </button>
          ))}
          <Button size="sm" variant="ghost" icon="locate" onClick={requestLocation} loading={geo === 'loading'} className="ml-auto">
            {location ? 'Actualizar ubicación' : 'Cerca de mí'}
          </Button>
        </div>
        {geo === 'denied' && <Notice tone="warn" className="mt-3" title="No tenemos permiso para usar tu ubicación">Puedes buscar tu cine por nombre o ciudad. Si quieres ver los más cercanos, permite la ubicación en tu navegador.</Notice>}
        {geo === 'error' && <Notice tone="warn" className="mt-3" title="No pudimos obtener tu ubicación">Busca tu cine por nombre o ciudad.</Notice>}
        {location && !searching && <p className="mt-2 text-xs text-subtle">Ordenados por distancia a tu ubicación actual. No guardamos tu ubicación.</p>}
      </div>

      {searching ? (
        <>
          <p className="mb-2 text-sm text-muted" aria-live="polite">{results.length === 0 ? 'No encontramos cines con esa búsqueda.' : `${results.length} ${results.length === 1 ? 'cine encontrado' : 'cines encontrados'}`}</p>
          <ul className="space-y-1">{results.map((c) => <Row key={c.id} c={c} />)}</ul>
        </>
      ) : tab === 'sugeridos' ? (
        suggested.length ? (
          <ul className="space-y-1">{suggested.map((c) => <Row key={c.id} c={c} />)}</ul>
        ) : (
          <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center text-sm text-muted">
            Aún no tienes cines recientes. Busca el tuyo, usa <strong className="text-fg">Cerca de mí</strong> o revisa <button type="button" className="font-semibold text-brand-300 underline" onClick={() => setTab('todos')}>todos los cines</button>.
          </div>
        )
      ) : tab === 'favoritos' ? (
        favList.length ? <ul className="space-y-1">{favList.map((c) => <Row key={c.id} c={c} />)}</ul> : (
          <div className="rounded-2xl border border-dashed border-line-strong p-5 text-center text-sm text-muted">Marca un cine con el corazón para tenerlo siempre a la mano.</div>
        )
      ) : location ? (
        <ul className="space-y-1">{results.map((c) => <Row key={c.id} c={c} />)}</ul>
      ) : (
        <div className="space-y-4">
          {grouped.map(([city, list]) => (
            <section key={city}>
              <h3 className="mb-1 px-1 text-xs font-bold uppercase tracking-wider text-subtle">{city} <span className="font-normal normal-case">· {list[0].state}</span></h3>
              <ul className="space-y-1">{list.map((c) => <Row key={c.id} c={c} />)}</ul>
            </section>
          ))}
        </div>
      )}
    </Dialog>
  );
}

/** Barra compacta "Estás viendo: X · Cambiar". */
export function CinemaBar({ className, compact }: { className?: string; compact?: boolean }) {
  const cinemaId = usePreferences((s) => s.cinemaId);
  const recents = usePreferences((s) => s.recents);
  const setCinema = usePreferences((s) => s.setCinema);
  const open = useUi((s) => s.openCinemaPicker);
  const c = getCinema(cinemaId);
  if (!c) {
    return (
      <div className={cn('surface flex flex-wrap items-start gap-3 p-4 sm:flex-nowrap sm:items-center', className)}>
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-brand-500/15 text-brand-300"><Icon name="pin" size={22} /></span>
        <div className="min-w-0 flex-1 basis-48">
          <p className="font-bold">¿En qué cine quieres ver tu película?</p>
          <p className="text-sm text-muted">Elige un cine para ver sólo sus horarios disponibles.</p>
          {recents.length > 0 && (
            <div className="mt-2 flex flex-wrap gap-2">
              {recents.slice(0, 3).map((id) => (
                <button key={id} type="button" onClick={() => setCinema(id)} className="rounded-full border border-line-strong px-3 py-1 text-sm text-muted hover:border-brand-400 hover:text-white">{getCinema(id)?.name}</button>
              ))}
            </div>
          )}
        </div>
        <Button icon="search" className="w-full sm:w-auto" onClick={() => open()}>Elegir cine</Button>
      </div>
    );
  }
  return (
    <div className={cn('flex items-center gap-3', compact ? '' : 'surface p-3 pl-4', className)}>
      <Icon name="pin" className="shrink-0 text-brand-300" />
      <div className="min-w-0 flex-1">
        <p className="text-xs text-subtle">Estás viendo</p>
        <p className="truncate font-bold">{c.name} <span className="font-normal text-muted">· {c.city}</span></p>
      </div>
      <Button variant="secondary" size="sm" onClick={() => open()}>Cambiar cine</Button>
    </div>
  );
}
