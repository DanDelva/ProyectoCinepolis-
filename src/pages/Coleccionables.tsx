import { getMovies } from '../data/movies';
import { Poster } from '../components/movies/Poster';
import { Badge } from '../components/ui/Misc';
import { money } from '../lib/format';
import { ButtonLink } from '../components/ui/Button';

const ITEMS = [
  { id: 'vaso-orbita', movie: 'orbita-cero', name: 'Vaso coleccionable con luz', price: 289, stock: 'Disponible' },
  { id: 'palomera-bosque', movie: 'bosque-de-cristal', name: 'Palomera Bosque de Cristal', price: 349, stock: 'Pocas piezas' },
  { id: 'cubeta-neon', movie: 'neon-2099', name: 'Cubeta Neón 2099', price: 399, stock: 'Disponible' },
  { id: 'llavero-charro', movie: 'charro-de-medianoche', name: 'Llavero del Charro', price: 129, stock: 'Agotado' },
];

export default function Coleccionables() {
  const movies = getMovies();
  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Coleccionables</h1>
      <p className="mt-1 max-w-2xl text-muted">Artículos de edición limitada inspirados en las películas. Se compran en dulcería; la disponibilidad varía por cine. Precios de demostración.</p>
      <ul className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
        {ITEMS.map((i) => {
          const m = movies.find((x) => x.id === i.movie)!;
          return (
            <li key={i.id} className="surface overflow-hidden">
              <Poster movie={m} showTitle={false} className="aspect-square" />
              <div className="p-4">
                <Badge tone={i.stock === 'Agotado' ? 'bad' : i.stock === 'Pocas piezas' ? 'warn' : 'ok'}>{i.stock}</Badge>
                <p className="mt-2 font-bold">{i.name}</p>
                <p className="text-xs text-muted">{m.title}</p>
                <p className="mt-2 text-lg font-extrabold">{money(i.price)}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <ButtonLink to="/alimentos" variant="secondary" className="mt-6">Ver menú de dulcería</ButtonLink>
    </div>
  );
}
