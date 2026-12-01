import { useState } from 'react';
import { useAccount } from '../store/account';
import { useOrders } from '../store/orders';
import { LoginDialog } from '../components/club/LoginDialog';
import { Button, ButtonLink } from '../components/ui/Button';
import { Badge, Notice } from '../components/ui/Misc';
import { Icon, type IconName } from '../components/ui/Icon';
import { PROMOTIONS } from '../data/promotions';
import { money } from '../lib/format';
import { friendlyDate } from '../lib/dates';
import { toast } from '../store/toasts';

const BENEFITS: { icon: IconName; title: string; body: string }[] = [
  { icon: 'sparkles', title: 'Acumula puntos', body: 'Recibe el 10 % de cada compra en puntos. 1 punto equivale a $1.' },
  { icon: 'popcorn', title: 'Cinéfila', body: 'Fila preferencial en dulcería.' },
  { icon: 'gift', title: 'Cumpleaños 2x1', body: '2x1 en Admisión General durante tu mes de cumpleaños.' },
  { icon: 'ticket', title: 'Martes 2x1', body: '2x1 en Admisión General todos los martes en salas tradicionales.' },
  { icon: 'tag', title: 'Combo Lunes', body: '20 % de descuento en combos para funciones de lunes.' },
];

export default function Club() {
  const { account, signOut } = useAccount();
  const orders = useOrders((s) => s.orders);
  const [login, setLogin] = useState(false);
  return (
    <div className="container-page max-w-5xl py-8">
      <div className="surface relative overflow-hidden p-6 sm:p-8">
        <div className="absolute -top-24 -right-20 h-72 w-72 rounded-full bg-club-500/25 blur-3xl" aria-hidden="true" />
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-club-400">Club Cinépolis</p>
        {account ? (
          <>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Hola, {account.name}</h1>
            <div className="mt-5 flex flex-wrap items-end gap-6">
              <div><p className="text-sm text-muted">Tus puntos</p><p className="text-4xl font-extrabold tabular-nums">{account.points}</p><p className="text-xs text-subtle">Equivalen a {money(account.points)}</p></div>
              <div><p className="text-sm text-muted">Nivel</p><Badge tone="club" className="mt-1 text-sm">{account.level}</Badge></div>
              <div className="ml-auto flex gap-2"><ButtonLink to="/cartelera" variant="club">Comprar boletos</ButtonLink><Button variant="secondary" icon="logout" onClick={() => { signOut(); toast({ tone: 'info', title: 'Cerraste sesión' }); }}>Cerrar sesión</Button></div>
            </div>
          </>
        ) : (
          <>
            <h1 className="mt-2 max-w-xl text-3xl font-extrabold tracking-tight text-balance">El club de todos: más películas, más beneficios</h1>
            <p className="mt-2 max-w-lg text-muted">Crear una cuenta es gratis y opcional. Puedes comprar boletos como invitado en cualquier momento.</p>
            <div className="mt-5 flex flex-wrap gap-2"><Button variant="club" onClick={() => setLogin(true)}>Iniciar sesión o crear cuenta</Button><ButtonLink to="/cartelera" variant="secondary">Comprar sin cuenta</ButtonLink></div>
          </>
        )}
      </div>
      <Notice tone="info" className="mt-4">Cuenta de demostración: los puntos e historial se guardan sólo en este navegador.</Notice>

      <section className="mt-10" aria-labelledby="ben"><h2 id="ben" className="text-xl font-bold">Beneficios</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b) => <li key={b.title} className="surface p-5"><Icon name={b.icon} className="text-club-400" /><p className="mt-2 font-bold">{b.title}</p><p className="mt-1 text-sm text-muted">{b.body}</p></li>)}
        </ul>
      </section>

      <section className="mt-10" aria-labelledby="promos-club"><h2 id="promos-club" className="text-xl font-bold">Promociones para socios</h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2">
          {PROMOTIONS.filter((p) => p.requiresAccount).map((p) => (
            <li key={p.id} className="surface p-5"><div className="flex items-center gap-2"><p className="font-bold">{p.name}</p><Badge tone={account ? 'ok' : 'club'}>{account ? 'Disponible' : 'Requiere cuenta'}</Badge></div><p className="mt-1 text-sm text-muted">{p.description}</p><p className="mt-2 text-xs text-subtle">{p.validity} · Se aplica al elegir boletos.</p></li>
          ))}
        </ul>
      </section>

      {account && (
        <section className="mt-10" aria-labelledby="hist"><h2 id="hist" className="text-xl font-bold">Historial</h2>
          {orders.length === 0 ? <p className="mt-3 text-sm text-muted">Aún no tienes compras.</p> : (
            <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
              {orders.map((o) => <li key={o.id} className="flex flex-wrap justify-between gap-2 p-4 text-sm"><span><strong>{o.movie.title}</strong> · {o.cinema.name} · {friendlyDate(new Date(o.showtime.startsAt), new Date())}</span><span className="text-muted">{money(o.total)} · <span className="text-club-400">+{o.pointsEarned} pts</span></span></li>)}
            </ul>
          )}
        </section>
      )}
      <LoginDialog open={login} onClose={() => setLogin(false)} />
    </div>
  );
}
