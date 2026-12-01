import { Link } from 'react-router-dom';
import type { Movie } from '../../domain/types';
import { Poster } from './Poster';
import { FormatTag, RatingBadge } from './Badges';
import { Badge } from '../ui/Misc';
import { Button } from '../ui/Button';
import { duration, fromDayKey, releaseLabel } from '../../lib/dates';
import { isPremiere } from '../../data/movies';
import { useStartPurchase } from '../../hooks/useStartPurchase';
import { downloadIcs } from '../../lib/ics';

export function MovieCard({ movie, nextShow }: { movie: Movie; nextShow?: string | null }) {
  const start = useStartPurchase();
  const premiere = isPremiere(movie);
  const soon = movie.status === 'soon';
  return (
    <article className="group flex flex-col">
      <Link to={`/pelicula/${movie.id}`} className="relative block overflow-hidden rounded-2xl shadow-[var(--shadow-card)] ring-1 ring-white/5 transition-transform duration-300 group-hover:-translate-y-1" aria-label={`Ver detalles de ${movie.title}`}>
        <Poster movie={movie} className="transition-transform duration-500 group-hover:scale-[1.03]" />
        <div className="absolute top-2 left-2 flex flex-wrap gap-1">
          {premiere && <Badge tone="gold">Estreno</Badge>}
          {soon && <Badge tone="brand">Estreno {releaseLabel(movie.releaseDate)}</Badge>}
          {movie.status === 'special' && <Badge tone="club">Evento especial</Badge>}
        </div>
      </Link>
      <div className="flex flex-1 flex-col pt-3">
        <h3 className="font-bold leading-snug">
          <Link to={`/pelicula/${movie.id}`} className="hover:text-brand-300">{movie.title}</Link>
        </h3>
        <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
          <RatingBadge rating={movie.rating} />
          <span>{duration(movie.durationMin)}</span>
          <span aria-hidden="true">·</span>
          <span className="truncate">{movie.genres.slice(0, 2).join(', ')}</span>
        </p>
        <div className="mt-2 flex flex-wrap gap-1">
          {movie.formats.map((f) => <FormatTag key={f} format={f} />)}
        </div>
        {nextShow && <p className="mt-2 text-xs text-ok-400"><span className="font-semibold">Próxima función:</span> {nextShow}</p>}
        <div className="mt-auto flex gap-2 pt-3">
          {soon ? (
            <Button
              variant="secondary"
              size="sm"
              block
              icon="calendar"
              onClick={() => downloadIcs({ title: `Estreno: ${movie.title}`, start: fromDayKey(movie.releaseDate), allDay: true, description: movie.synopsis })}
            >
              Recordar estreno
            </Button>
          ) : (
            <Button size="sm" block icon="ticket" onClick={() => start.withMovie(movie.id)} aria-label={`Comprar boletos para ${movie.title}`}>
              Comprar boletos
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

export function MovieCardSkeleton() {
  return (
    <div aria-hidden="true">
      <div className="skeleton aspect-[2/3] rounded-2xl" />
      <div className="skeleton mt-3 h-4 w-3/4" />
      <div className="skeleton mt-2 h-3 w-1/2" />
      <div className="skeleton mt-3 h-9 w-full rounded-xl" />
    </div>
  );
}
