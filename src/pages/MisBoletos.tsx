import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAccount } from '../store/account';
import { Button } from '../components/ui/Button';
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

/** Recuperar una compra hecha como invitado con el número de orden y el correo. */
function FindOrder() {
  const orders = useOrders((s) => s.orders);
  const nav = useNavigate();
  const [id, setId] = useState('');
  const [email, setEmail] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = id.trim().toUpperCase();
    if (!/^CX-[A-Z0-9]{4,}$/.test(code)) { setMsg('El número de orden empieza con «CX-», por ejemplo CX-5B1F1C55. Está en tu correo de confirmación.'); return; }
    if (!email.trim()) { setMsg('Escribe el correo con el que compraste.'); return; }
    const o = orders.find((x) => x.id === code && x.buyer.email.toLowerCase() === email.trim().toLowerCase());
    if (o) { nav(`/orden/${o.id}`); return; }
    setMsg('No encontramos una compra con esos datos. Revisa el número de orden y el correo. (En esta demostración sólo se encuentran compras hechas en este navegador.)');
  };
  return (
    <section className="surface mt-8 p-5" aria-labelledby="find-h">
      <h2 id="find-h" className="font-bold">¿Compraste como invitado? Encuentra tu compra</h2>
      <p className="mt-1 text-sm text-muted">No necesitas cuenta: usa el número de orden y el correo de la compra.</p>
      <form onSubmit={submit} noValidate className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
        <div><label className="label" htmlFor="fo-id">Número de orden</label><input id="fo-id" className="field font-mono uppercase" placeholder="CX-…" value={id} onChange={(e) => { setId(e.target.value); setMsg(null); }} /></div>
        <div><label className="label" htmlFor="fo-email">Correo</label><input id="fo-email" className="field" type="email" inputMode="email" autoCapitalize="none" value={email} onChange={(e) => { setEmail(e.target.value); setMsg(null); }} /></div>
        <Button type="submit" icon="search">Buscar compra</Button>
      </form>
      {msg && <p role="alert" className="mt-3 text-sm font-semibold text-warn-400">{msg}</p>}
    </section>
  );
}

export default function MisBoletos() {
  const account = useAccount((s) => s.account);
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
      <p className="mt-1 text-sm text-muted">{account ? `Compras de ${account.name} y las hechas en este dispositivo (demostración).` : 'Compras de demostración guardadas en este navegador. No necesitas cuenta para verlas.'}</p>
      {orders.length === 0 ? (
        <div className="mt-6"><EmptyState icon="ticket" title="Aún no tienes boletos" message="Cuando compres, tus boletos aparecerán aquí."><ButtonLink to="/cartelera">Ver cartelera</ButtonLink></EmptyState></div>
      ) : (
        <>
          {upcoming.length > 0 && <section className="mt-6"><h2 className="mb-3 text-lg font-bold">Próximas funciones</h2><ul className="space-y-2">{upcoming.map((o) => <Row key={o.id} o={o} />)}</ul></section>}
          {past.length > 0 && <section className="mt-8"><h2 className="mb-3 text-lg font-bold text-muted">Funciones pasadas</h2><ul className="space-y-2 opacity-80">{past.map((o) => <Row key={o.id} o={o} />)}</ul></section>}
        </>
      )}
      <FindOrder />
    </div>
  );
}
