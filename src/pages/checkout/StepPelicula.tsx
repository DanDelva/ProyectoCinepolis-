import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCheckout } from '../../store/checkout';
import { getMovies, getMovie } from '../../data/movies';
import { Poster } from '../../components/movies/Poster';
import { RatingBadge } from '../../components/movies/Badges';
import { duration } from '../../lib/dates';
import { cn, normalize } from '../../lib/format';
import { Icon } from '../../components/ui/Icon';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { Button } from '../../components/ui/Button';

/** Paso 1. Si la compra inició desde una película, sólo se muestra el resumen con opción a cambiarla. */
export default function StepPelicula() {
  const nav = useNavigate();
  const { movieId, setMovie } = useCheckout();
  const current = getMovie(movieId ?? undefined);
  const [changing, setChanging] = useState(!current);
  const [q, setQ] = useState('');
  const list = useMemo(() => getMovies().filter((m) => m.status !== 'soon' && (!q || normalize(m.title).includes(normalize(q)))), [q]);

  useFlowAction({
    label: 'Continuar a horarios',
    disabled: !current,
    hint: current ? null : 'Elige una película para continuar.',
    onClick: () => nav('/comprar/funcion'),
  });

  return (
    <section aria-labelledby="h-pel">
      <h1 id="h-pel" className="text-2xl font-extrabold tracking-tight">¿Qué película quieres ver?</h1>
      {current && !changing && (
        <div className="surface mt-5 flex items-center gap-4 p-4">
          <Poster movie={current} showTitle={false} className="w-16 shrink-0 rounded-lg" />
          <div className="min-w-0 flex-1">
            <p className="text-lg font-bold">{current.title}</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-muted"><RatingBadge rating={current.rating} withLabel /> · {duration(current.durationMin)}</p>
          </div>
          <Button variant="secondary" size="sm" onClick={() => setChanging(true)}>Cambiar</Button>
        </div>
      )}
      {changing && (
        <>
          <label className="relative mt-5 block">
            <span className="sr-only">Buscar película</span>
            <Icon name="search" className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-subtle" />
            <input type="search" value={q} onChange={(e) => setQ(e.target.value)} className="field pl-11" placeholder="Buscar película o evento" />
          </label>
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-4 xl:grid-cols-5">
            {list.map((m) => (
              <li key={m.id}>
                <button type="button" aria-pressed={m.id === movieId} onClick={() => { setMovie(m.id); nav('/comprar/funcion'); }}
                  className={cn('group block w-full text-left', m.id === movieId && 'ring-2 ring-brand-400 rounded-xl')}>
                  <Poster movie={m} className="rounded-xl transition-transform group-hover:-translate-y-0.5" />
                  <span className="mt-1.5 flex items-center gap-1.5 text-xs text-muted"><RatingBadge rating={m.rating} /> {duration(m.durationMin)}</span>
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
