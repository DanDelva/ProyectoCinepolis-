import { Link } from 'react-router-dom';
import { getMovies } from '../data/movies';
import { FORMATS, ROOM_TYPES } from '../data/glossary';
import type { Format, RoomType } from '../domain/types';
import { MovieCard } from '../components/movies/MovieCard';
import { Icon } from '../components/ui/Icon';

export default function Peliculas() {
  const movies = getMovies();
  const featured = movies.filter((m) => m.featured);
  const soon = movies.filter((m) => m.status === 'soon');
  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Películas</h1>
      <p className="mt-1 text-muted">Destacadas, próximos estrenos y las experiencias disponibles en nuestras salas.</p>

      <section className="mt-8" aria-labelledby="dest">
        <h2 id="dest" className="text-xl font-bold">Destacadas</h2>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-6">{featured.map((m) => <li key={m.id}><MovieCard movie={m} /></li>)}</ul>
      </section>
      <section className="mt-12" aria-labelledby="prox">
        <div className="flex items-end justify-between"><h2 id="prox" className="text-xl font-bold">Próximamente</h2><Link to="/cartelera?tipo=soon" className="text-sm font-semibold text-brand-300 hover:underline">Ver en cartelera</Link></div>
        <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4">{soon.map((m) => <li key={m.id}><MovieCard movie={m} /></li>)}</ul>
      </section>
      <section className="mt-12" aria-labelledby="fmts">
        <h2 id="fmts" className="text-xl font-bold">Formatos</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {(Object.keys(FORMATS) as Format[]).map((f) => (
            <li key={f} className="surface p-5"><p className="text-lg font-extrabold">{FORMATS[f].label}</p><p className="mt-1 text-sm text-muted">{FORMATS[f].description}</p></li>
          ))}
        </ul>
      </section>
      <section className="mt-12" aria-labelledby="salas">
        <h2 id="salas" className="text-xl font-bold">Tipos de sala</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-3">
          {(Object.keys(ROOM_TYPES) as RoomType[]).map((r) => (
            <li key={r} className="surface p-5"><Icon name="sparkles" className="text-gold-400" /><p className="mt-2 text-lg font-extrabold">{ROOM_TYPES[r].label}</p><p className="mt-1 text-sm text-muted">{ROOM_TYPES[r].description}</p></li>
          ))}
        </ul>
      </section>
    </div>
  );
}
