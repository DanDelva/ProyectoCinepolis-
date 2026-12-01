import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Movie } from '../../domain/types';
import { Poster } from './Poster';
import { RatingBadge } from './Badges';
import { Button, ButtonLink, IconButton } from '../ui/Button';
import { duration } from '../../lib/dates';
import { cn } from '../../lib/format';
import { useStartPurchase } from '../../hooks/useStartPurchase';
import { isPremiere } from '../../data/movies';
import { Badge } from '../ui/Misc';

/**
 * Hero cinematográfico. El carrusel avanza lento (9 s), se pausa al pasar el cursor,
 * al enfocar o con "reducir movimiento", y siempre se puede controlar manualmente.
 */
export function Hero({ movies }: { movies: Movie[] }) {
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const start = useStartPurchase();
  const reduce = useRef(typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    if (paused || reduce.current || movies.length < 2) return;
    const id = window.setTimeout(() => setI((x) => (x + 1) % movies.length), 9000);
    return () => window.clearTimeout(id);
  }, [i, paused, movies.length]);
  const m = movies[i];
  if (!m) return null;
  const go = (d: number) => setI((x) => (x + d + movies.length) % movies.length);

  return (
    <section
      aria-roledescription="carrusel"
      aria-label="Películas destacadas"
      className="relative isolate overflow-hidden border-b border-line"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocusCapture={() => setPaused(true)}
      onBlurCapture={() => setPaused(false)}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; setPaused(true); }}
      onTouchEnd={(e) => {
        const t = touch.current; touch.current = null; setPaused(false);
        if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x; const dy = e.changedTouches[0].clientY - t.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1);
      }}
    >
      <div key={m.id} className="absolute inset-0 -z-10 animate-fade-in">
        <Poster movie={m} wide showTitle={false} className="h-full w-full !aspect-auto opacity-80" />
        <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/20" />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-transparent to-ink-950/40" />
      </div>
      <div className="container-page grid min-h-[22rem] items-center gap-8 py-8 sm:min-h-[30rem] md:grid-cols-[1fr_auto] md:py-14">
        <div key={`t-${m.id}`} className="max-w-xl animate-fade-up" aria-live="polite">
          <div className="mb-3 flex flex-wrap items-center gap-2">
            {isPremiere(m) && <Badge tone="gold">Estreno</Badge>}
            <RatingBadge rating={m.rating} withLabel />
          </div>
          <h1 className="text-[2.1rem] font-extrabold leading-[1.02] tracking-tight text-balance sm:text-5xl lg:text-6xl">{m.title}</h1>
          <p className="mt-2 text-base font-semibold text-gold-400 sm:mt-3 sm:text-lg">{m.tagline}</p>
          <p className="mt-3 line-clamp-2 max-w-lg sm:line-clamp-3 text-[0.95rem] text-muted">{m.synopsis}</p>
          <p className="mt-4 text-sm text-muted">{m.genres.join(' · ')} <span className="mx-1.5 text-subtle">|</span> {duration(m.durationMin)}</p>
          <div className="mt-5 grid grid-cols-[1.4fr_1fr] gap-2.5 sm:mt-6 sm:flex sm:gap-3">
            <Button size="lg" className="!px-3 sm:!px-6" icon="ticket" onClick={() => start.withMovie(m.id)}>Comprar boletos</Button>
            <ButtonLink size="lg" variant="secondary" className="!px-3 sm:!px-6" to={`/pelicula/${m.id}`}>Ver película</ButtonLink>
          </div>
        </div>
        <Link to={`/pelicula/${m.id}`} key={`p-${m.id}`} className="hidden w-60 animate-fade-up overflow-hidden rounded-2xl shadow-[var(--shadow-pop)] ring-1 ring-white/10 md:block lg:w-64" tabIndex={-1} aria-hidden="true">
          <Poster movie={m} />
        </Link>
      </div>
      <div className="container-page flex items-center gap-3 pb-10 sm:pb-12">
        <IconButton icon="chevron-left" label="Película anterior" onClick={() => go(-1)} className="bg-ink-900/70" />
        <div className="flex gap-1.5" role="tablist" aria-label="Elegir película destacada">
          {movies.map((x, k) => (
            <button key={x.id} type="button" role="tab" aria-selected={k === i} aria-label={`${k + 1} de ${movies.length}: ${x.title}`} onClick={() => setI(k)}
              className={cn('h-1.5 rounded-full transition-all', k === i ? 'w-8 bg-brand-400' : 'w-4 bg-white/25 hover:bg-white/45')} />
          ))}
        </div>
        <IconButton icon="chevron-right" label="Siguiente película" onClick={() => go(1)} className="bg-ink-900/70" />
      </div>
    </section>
  );
}
