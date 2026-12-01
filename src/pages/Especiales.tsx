import { getMovies } from '../data/movies';
import { MovieCard } from '../components/movies/MovieCard';

export default function Especiales() {
  const events = getMovies().filter((m) => m.status === 'special');
  const sections = [
    { title: '+Que Cine: conciertos, ópera y eventos', ids: ['concierto-sinfonico', 'opera-carmen'] },
    { title: 'Sala de Arte y ciclos', ids: ['ciclo-cine-de-oro'] },
    { title: 'Festivales', ids: ['festival-anime'] },
  ];
  return (
    <div className="container-page py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Especiales</h1>
      <p className="mt-1 max-w-2xl text-muted">Eventos y ciclos con nombre completo y su tipo bien identificado: sin prefijos ni abreviaturas que haya que adivinar.</p>
      {sections.map((s) => (
        <section key={s.title} className="mt-8">
          <h2 className="text-xl font-bold">{s.title}</h2>
          <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-5">
            {events.filter((e) => s.ids.includes(e.id)).map((m) => <li key={m.id}><MovieCard movie={m} /></li>)}
          </ul>
        </section>
      ))}
    </div>
  );
}
