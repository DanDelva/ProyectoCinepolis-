import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Dialog } from '../ui/Dialog';
import { Icon } from '../ui/Icon';
import { useUi } from '../../store/ui';
import { getMovies } from '../../data/movies';
import { CINEMAS } from '../../data/cinemas';
import { normalize } from '../../lib/format';
import { Poster } from '../movies/Poster';
import { RatingBadge } from '../movies/Badges';
import { duration } from '../../lib/dates';
import { usePreferences } from '../../store/preferences';
import { toast } from '../../store/toasts';

/** Búsqueda global de películas, eventos y cines (sin acentos, con conteo de resultados). */
export function SearchDialog() {
  const { searchOpen, setSearch } = useUi();
  const [q, setQ] = useState('');
  const nav = useNavigate();
  const setCinema = usePreferences((s) => s.setCinema);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      const typing = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
      if ((e.key === 'k' && (e.metaKey || e.ctrlKey)) || (e.key === '/' && !typing)) {
        e.preventDefault();
        setSearch(true);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [setSearch]);

  const nq = normalize(q);
  const movies = useMemo(() => (nq ? getMovies().filter((m) => normalize(`${m.title} ${m.genres.join(' ')} ${m.cast.join(' ')} ${m.director}`).includes(nq)) : []), [nq]);
  const cinemas = useMemo(() => (nq ? CINEMAS.filter((c) => normalize(`${c.name} ${c.city} ${c.state}`).includes(nq)).slice(0, 5) : []), [nq]);
  const total = movies.length + cinemas.length;
  const close = () => { setSearch(false); setQ(''); };

  return (
    <Dialog open={searchOpen} onClose={close} title="Buscar" size="lg">
      <label className="relative block">
        <span className="sr-only">Buscar películas, eventos o cines</span>
        <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
        <input autoFocus type="search" value={q} onChange={(e) => setQ(e.target.value)} className="field pl-11" placeholder="Película, género, actor o cine" enterKeyHint="search" />
      </label>
      <p className="mt-3 text-sm text-muted" aria-live="polite">
        {!nq ? 'Escribe para buscar. Atajo: tecla / o Ctrl + K.' : total === 0 ? `Sin resultados para «${q}». Revisa la ortografía o prueba con otro término.` : `${total} ${total === 1 ? 'resultado encontrado' : 'resultados encontrados'}`}
      </p>
      {movies.length > 0 && (
        <section className="mt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-subtle">Películas y eventos</h3>
          <ul className="space-y-1.5">
            {movies.map((m) => (
              <li key={m.id}>
                <button type="button" onClick={() => { close(); nav(`/pelicula/${m.id}`); }} className="flex w-full items-center gap-3 rounded-2xl p-2 text-left hover:bg-ink-800">
                  <Poster movie={m} showTitle={false} className="w-11 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{m.title}</span>
                    <span className="flex items-center gap-2 text-xs text-muted"><RatingBadge rating={m.rating} /> {duration(m.durationMin)} · {m.genres.join(', ')}</span>
                  </span>
                  <span className="text-xs text-subtle">{m.status === 'now' ? 'En cartelera' : m.status === 'soon' ? 'Próximamente' : 'Evento especial'}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {cinemas.length > 0 && (
        <section className="mt-4">
          <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-subtle">Cines</h3>
          <ul className="space-y-1.5">
            {cinemas.map((c) => (
              <li key={c.id}>
                <button type="button" onClick={() => { setCinema(c.id); close(); toast({ tone: 'success', title: `Cine seleccionado: ${c.name}` }); nav('/horarios'); }} className="flex w-full items-center gap-3 rounded-2xl p-2.5 text-left hover:bg-ink-800">
                  <span className="grid h-10 w-10 place-items-center rounded-xl bg-ink-800 text-brand-300"><Icon name="pin" /></span>
                  <span className="min-w-0 flex-1"><span className="block font-semibold">{c.name}</span><span className="block truncate text-xs text-muted">{c.city} · {c.address}</span></span>
                  <span className="text-xs font-semibold text-brand-300">Ver horarios</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
    </Dialog>
  );
}
