import { CinemaBar } from '../components/cinema/CinemaPicker';
import { Catalog } from '../components/movies/Catalog';
import { useSearchParams } from 'react-router-dom';
import type { MovieStatus } from '../domain/types';

export default function Cartelera() {
  const [sp] = useSearchParams();
  const tab = (sp.get('tipo') as MovieStatus) || 'now';
  return (
    <div className="container-page py-8">
      <CinemaBar className="mb-8" />
      <Catalog heading="Cartelera" initialTab={['now', 'soon', 'special'].includes(tab) ? tab : 'now'} />
    </div>
  );
}
