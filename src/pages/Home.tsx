import { Link } from 'react-router-dom';
import { getMovies } from '../data/movies';
import { Hero } from '../components/movies/Hero';
import { CinemaBar } from '../components/cinema/CinemaPicker';
import { Catalog } from '../components/movies/Catalog';
import { NowShowing } from '../components/movies/NowShowing';
import { useOrders } from '../store/orders';
import { useAccount } from '../store/account';
import { Icon } from '../components/ui/Icon';
import { ButtonLink } from '../components/ui/Button';
import { PROMOTIONS } from '../data/promotions';
import { usePreferences } from '../store/preferences';
import { useStartPurchase } from '../hooks/useStartPurchase';
import { getMovie } from '../data/movies';
import { Poster } from '../components/movies/Poster';

/** Atajo para usuarios frecuentes (heurística 7): volver a comprar. */
function BuyAgain() {
  const orders = useOrders((s) => s.orders);
  const setCinema = usePreferences((s) => s.setCinema);
  const start = useStartPurchase();
  const last = orders[0];
  const movie = last ? getMovie(last.movie.id) : undefined;
  if (!last || !movie || movie.status === 'soon') return null;
  return (
    <section className="container-page mt-8" aria-labelledby="buy-again">
      <div className="surface flex items-center gap-4 p-4">
        <Poster movie={movie} showTitle={false} className="w-14 shrink-0 rounded-lg" />
        <div className="min-w-0 flex-1">
          <h2 id="buy-again" className="text-sm text-subtle">Tu compra más reciente</h2>
          <p className="truncate font-bold">{movie.title} · {last.cinema.name}</p>
        </div>
        <button type="button" onClick={() => { setCinema(last.cinema.id); start.withMovie(movie.id); }} className="rounded-xl bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-400">
          Comprar de nuevo
        </button>
      </div>
    </section>
  );
}

export default function Home() {
  const featured = getMovies().filter((m) => m.featured);
  const account = useAccount((s) => s.account);
  return (
    <>
      <Hero movies={featured} />
      <div className="container-page -mt-6 relative z-10"><CinemaBar /></div>
      <BuyAgain />
      <NowShowing />
      <div className="container-page mt-12"><Catalog /></div>

      <section className="container-page mt-16" aria-labelledby="promos-home">
        <div className="flex items-end justify-between gap-3">
          <h2 id="promos-home" className="text-2xl font-extrabold tracking-tight">Promociones</h2>
          <Link to="/promociones" className="text-sm font-semibold text-brand-300 hover:underline">Ver todas</Link>
        </div>
        <ul className="mt-5 grid gap-4 sm:grid-cols-3">
          {PROMOTIONS.slice(0, 3).map((p) => (
            <li key={p.id} className="surface flex flex-col p-5">
              <Icon name="tag" className="text-gold-400" />
              <h3 className="mt-3 font-bold">{p.name}</h3>
              <p className="mt-1 flex-1 text-sm text-muted">{p.short}. {p.validity}.</p>
              <p className="mt-3 text-xs text-subtle">{p.requiresAccount ? 'Requiere cuenta Club Cinépolis' : 'No requiere cuenta'} · Se aplica al elegir boletos</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="container-page mt-12" aria-labelledby="club-home">
        <div className="surface relative overflow-hidden p-6 sm:p-8">
          <div className="absolute -top-20 -right-16 h-64 w-64 rounded-full bg-club-500/25 blur-3xl" aria-hidden="true" />
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-club-400">Club Cinépolis</p>
          <h2 id="club-home" className="mt-2 max-w-lg text-2xl font-extrabold tracking-tight text-balance">{account ? `Hola, ${account.name.split(' ')[0]}. Tienes ${account.points} puntos.` : 'Acumula el 10 % de tus compras en puntos'}</h2>
          <p className="mt-2 max-w-lg text-sm text-muted">Martes 2x1, Cumpleaños 2x1 y Combo Lunes. Iniciar sesión es opcional: siempre puedes comprar como invitado.</p>
          <ButtonLink to="/club" variant="club" className="mt-5" iconRight="arrow-right">{account ? 'Ver mis beneficios' : 'Conocer beneficios'}</ButtonLink>
        </div>
      </section>
    </>
  );
}
