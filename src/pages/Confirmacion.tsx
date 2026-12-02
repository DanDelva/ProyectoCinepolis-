import { useEffect } from 'react';
import { useLocation, useParams } from 'react-router-dom';
import { useCheckout } from '../store/checkout';
import { useOrders } from '../store/orders';
import { TicketPass } from '../components/ticket/TicketPass';
import { Countdown, mapsUrl } from '../components/ticket/Countdown';
import { haptic } from '../lib/haptics';
import { Button, ButtonLink } from '../components/ui/Button';
import { EmptyState, Notice } from '../components/ui/Misc';
import { downloadIcs } from '../lib/ics';
import { Icon } from '../components/ui/Icon';
import { toast } from '../store/toasts';
import { money } from '../lib/format';
import { friendlyDate, time12 } from '../lib/dates';
import { SaveToAccount } from '../components/club/SaveToAccount';

function CheckMark() {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden="true" className="animate-pop">
      <circle cx="36" cy="36" r="34" fill="rgb(34 197 94 / 0.15)" stroke="rgb(74 222 128)" strokeWidth="3" />
      <path d="M22 37l9 9 19-20" fill="none" stroke="rgb(74 222 128)" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" strokeDasharray="48" className="animate-check" />
    </svg>
  );
}

/** Paso 8. Confirmación tranquila y clara, con acciones funcionales. */
export default function Confirmacion() {
  const { id } = useParams();
  const order = useOrders((s) => s.orders.find((o) => o.id === id));
  const fresh = (useLocation().state as { fresh?: boolean } | null)?.fresh;
  useEffect(() => {
    const c = useCheckout.getState();
    if (order && c.showtime?.id === order.showtime.id && c.seats.every((s) => order.seats.includes(s))) { c.reset(); haptic([15, 60, 30]); }
  }, [order]);
  if (!order) {
    return <div className="container-page py-16"><EmptyState icon="ticket" title="No encontramos esta orden" message="Las órdenes de demostración se guardan sólo en este navegador."><ButtonLink to="/mis-boletos">Ver mis boletos</ButtonLink></EmptyState></div>;
  }
  const start = new Date(order.showtime.startsAt);
  const shareText = `Voy a ver «${order.movie.title}» en ${order.cinema.name}, ${friendlyDate(start, new Date())} a las ${time12(start)}. Asientos: ${order.seats.join(', ')}.`;
  const share = async () => {
    try {
      if (navigator.share) { await navigator.share({ title: order.movie.title, text: shareText }); return; }
      await navigator.clipboard.writeText(shareText);
      toast({ tone: 'success', title: 'Detalles copiados', body: 'Pégalos en tu app de mensajes favorita.' });
    } catch { /* el usuario canceló */ }
  };

  return (
    <div className="container-page max-w-3xl py-8 sm:py-12">
      <div className="no-print flex flex-col items-center text-center">
        <CheckMark />
        <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-balance">{fresh ? '¡Listo! Tu compra está confirmada' : 'Tu boleto'}</h1>
        <p className="mt-2 max-w-lg text-muted">Orden <strong className="font-mono text-fg">{order.id}</strong>. Enviaríamos la confirmación a <strong className="text-fg">{order.buyer.email}</strong>.</p>
        {order.pointsEarned > 0 && <p className="mt-1 text-sm text-club-400">Sumaste {order.pointsEarned} puntos Club Cinépolis.</p>}
        <Countdown startsAt={order.showtime.startsAt} durationMin={order.movie.durationMin} className="mt-3" />
      </div>
      <Notice tone="warn" className="no-print mt-6" title="Compra de demostración">Este pedido se procesó en un entorno de prueba: no se realizó ningún cargo y el boleto no es válido en taquilla.</Notice>

      <div className="mt-6 animate-fade-up"><TicketPass order={order} /></div>

      <div className="no-print mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Button variant="secondary" icon="download" onClick={() => window.print()}>Guardar</Button>
        <Button variant="secondary" icon="calendar" onClick={() => downloadIcs({ title: `${order.movie.title} · ${order.cinema.name}`, start, end: new Date(start.getTime() + order.movie.durationMin * 60_000), location: `${order.cinema.name}, ${order.cinema.address}`, description: `Sala ${order.showtime.room}. Asientos ${order.seats.join(', ')}. Orden ${order.id} (demostración).` })}>Calendario</Button>
        <Button variant="secondary" icon="share" onClick={share}>Compartir</Button>
        <a href={mapsUrl(order.cinema.name, order.cinema.address, order.cinema.city)} target="_blank" rel="noopener noreferrer" className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-line-strong bg-ink-800 px-4 text-[0.95rem] font-semibold hover:bg-ink-700"><Icon name="pin" size={18} /> Cómo llegar</a>
      </div>

      <SaveToAccount order={order} />

      <section className="no-print surface mt-6 p-5" aria-label="Desglose del pago">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Boletos</dt><dd>{money(order.ticketsSubtotal)}</dd></div>
          {order.foodSubtotal > 0 && <div className="flex justify-between"><dt className="text-muted">Alimentos</dt><dd>{money(order.foodSubtotal)}</dd></div>}
          <div className="flex justify-between"><dt className="text-muted">Cargo por servicio</dt><dd>{money(order.serviceFee)}</dd></div>
          {order.discounts.map((d) => <div key={d.label} className="flex justify-between text-ok-400"><dt>{d.label}</dt><dd>−{money(d.amount)}</dd></div>)}
          <div className="flex justify-between border-t border-line pt-2 text-base font-bold"><dt>Total pagado (prueba)</dt><dd>{money(order.total)}</dd></div>
        </dl>
      </section>

      <div className="no-print mt-6 rounded-2xl border border-line p-4 text-sm text-muted">
        <p className="font-semibold text-fg">¿Qué sigue?</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Llega 15 minutos antes y muestra tu código QR en la entrada de la sala.</li>
          {order.food.length > 0 && <li>Recoge tus alimentos en dulcería mostrando el mismo código.</li>}
          <li>Puedes consultar este boleto cuando quieras en «Mis boletos».</li>
        </ul>
      </div>
      <div className="no-print mt-6 flex flex-wrap justify-center gap-3">
        <ButtonLink to="/mis-boletos" variant="secondary" icon="ticket">Mis boletos</ButtonLink>
        <ButtonLink to="/" variant="ghost">Volver al inicio</ButtonLink>
      </div>
    </div>
  );
}
