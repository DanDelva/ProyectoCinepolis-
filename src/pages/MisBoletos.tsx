import { Link } from 'react-router-dom';
import { useOrders } from '../store/orders';
import { EmptyState } from '../components/ui/Misc';
import { ButtonLink } from '../components/ui/Button';
import { friendlyDate, time12 } from '../lib/dates';
import { money } from '../lib/format';
import { getMovie } from '../data/movies';
import { Poster } from '../components/movies/Poster';
import { Badge } from '../components/ui/Misc';
import { Icon } from '../components/ui/Icon';
import { Countdown } from '../components/ticket/Countdown';

export default function MisBoletos() {
  const orders = useOrders((s) => s.orders);
  const nowMs = Date.now();
  const upcoming = orders.filter((o) => new Date(o.showtime.startsAt).getTime() + o.movie.durationMin * 60_000 > nowMs);
  const past = orders.filter((o) => !upcoming.includes(o));
  const Row = ({ o }: { o: (typeof orders)[number] }) => {
    const m = getMovie(o.movie.id);
    const d = new Date(o.showtime.startsAt);
    return (
      <li>
        <Link to={`/orden/${o.id}`} className="surface flex items-center gap-4 p-3 hover:border-brand-400">
          {m && <Poster movie={m} showTitle={false} className="w-14 shrink-0 rounded-lg" />}
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{o.movie.title}</p>
            <p className="text-sm text-muted">{friendlyDate(d, new Date())} · {time12(d)} · {o.cinema.name}</p>
            <p className="text-xs text-subtle">Asientos {o.seats.join(', ')} · {money(o.total)} · <span className="font-mono">{o.id}</span></p>
            <Countdown startsAt={o.showtime.startsAt} durationMin={o.movie.durationMin} className="mt-1.5 !px-2 !py-0.5 !text-xs" />
          </div>
          <Badge tone="gold">Demo</Badge>
          <Icon name="chevron-right" className="text-subtle" />
        </Link>
      </li>
    );
  };
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Mis boletos</h1>
      <p className="mt-1 text-sm text-muted">Compras de demostración guardadas en este navegador.</p>
      {orders.length === 0 ? (
        <div className="mt-6"><EmptyState icon="ticket" title="Aún no tienes boletos" message="Cuando compres, tus boletos aparecerán aquí."><ButtonLink to="/cartelera">Ver cartelera</ButtonLink></EmptyState></div>
      ) : (
        <>
          {upcoming.length > 0 && <section className="mt-6"><h2 className="mb-3 text-lg font-bold">Próximas funciones</h2><ul className="space-y-2">{upcoming.map((o) => <Row key={o.id} o={o} />)}</ul></section>}
          {past.length > 0 && <section className="mt-8"><h2 className="mb-3 text-lg font-bold text-muted">Funciones pasadas</h2><ul className="space-y-2 opacity-80">{past.map((o) => <Row key={o.id} o={o} />)}</ul></section>}
        </>
      )}
    </div>
  );
}
