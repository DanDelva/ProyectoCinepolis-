import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import type { DemoOrder } from '../../store/orders';
import { FORMATS, LANGUAGES, ROOM_TYPES } from '../../data/glossary';
import { friendlyDate, time12 } from '../../lib/dates';
import { money } from '../../lib/format';
import { RatingBadge } from '../movies/Badges';
import { getMovie } from '../../data/movies';
import { Poster } from '../movies/Poster';
import { BRAND_LABEL } from '../../lib/card';

/** Boleto digital con código QR (marcado como DEMOSTRACIÓN: no válido en taquilla). */
export function TicketPass({ order }: { order: DemoOrder }) {
  const [qr, setQr] = useState<string | null>(null);
  useEffect(() => {
    QRCode.toDataURL(`DEMO-NO-VALIDO|${order.id}|${order.showtime.id}|${order.seats.join(',')}`, { margin: 1, width: 360, color: { dark: '#071330', light: '#ffffff' } })
      .then(setQr).catch(() => setQr(null));
  }, [order]);
  const movie = getMovie(order.movie.id);
  const start = new Date(order.showtime.startsAt);
  return (
    <article className="print-ticket overflow-hidden rounded-3xl border border-line bg-ink-900 shadow-[var(--shadow-pop)]" aria-label={`Boleto de ${order.movie.title}`}>
      <div className="relative flex gap-4 bg-gradient-to-br from-brand-700/60 to-ink-900 p-5">
        {movie && <Poster movie={movie} showTitle={false} className="w-20 shrink-0 rounded-xl ring-1 ring-white/15" />}
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-300">Boleto digital · Demostración</p>
          <h2 className="mt-1 text-xl font-extrabold leading-tight">{order.movie.title}</h2>
          <p className="mt-1 flex items-center gap-2 text-xs text-muted"><RatingBadge rating={order.movie.rating} withLabel /></p>
        </div>
      </div>
      <div className="grid gap-5 p-5 sm:grid-cols-[1fr_auto]">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
          <div className="col-span-2"><dt className="text-xs text-subtle">Cine</dt><dd className="font-semibold">{order.cinema.name}</dd><dd className="text-xs text-muted">{order.cinema.address}, {order.cinema.city}</dd></div>
          <div><dt className="text-xs text-subtle">Fecha</dt><dd className="font-semibold">{friendlyDate(start, new Date())}</dd></div>
          <div><dt className="text-xs text-subtle">Hora</dt><dd className="text-lg font-extrabold">{time12(start)}</dd></div>
          <div><dt className="text-xs text-subtle">Sala</dt><dd className="font-semibold">{order.showtime.room}{order.showtime.roomType !== 'TRADICIONAL' ? ` · ${ROOM_TYPES[order.showtime.roomType].label}` : ''}</dd></div>
          <div><dt className="text-xs text-subtle">Formato</dt><dd className="font-semibold">{FORMATS[order.showtime.format].label} · {LANGUAGES[order.showtime.language].label}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-subtle">Asientos</dt><dd className="text-lg font-extrabold tracking-wide">{order.seats.join(' · ')}</dd></div>
          <div className="col-span-2"><dt className="text-xs text-subtle">Boletos</dt><dd>{order.tickets.map((t) => `${t.qty} ${t.label}`).join(', ')}</dd></div>
          {order.food.length > 0 && <div className="col-span-2"><dt className="text-xs text-subtle">Alimentos (recoger en dulcería)</dt><dd>{order.food.map((f) => `${f.qty} × ${f.name}${f.variant && !['Único', 'Única'].includes(f.variant) ? ` (${f.variant})` : ''}`).join(', ')}</dd></div>}
        </dl>
        <div className="flex flex-col items-center gap-2">
          <div className="grid h-40 w-40 place-items-center rounded-2xl bg-white p-2">
            {qr ? <img src={qr} alt={`Código QR de la orden ${order.id} (demostración, no válido)`} className="h-full w-full" /> : <span className="text-xs text-ink-900">Generando código…</span>}
          </div>
          <p className="font-mono text-sm font-bold tracking-widest">{order.id}</p>
          <p className="max-w-40 text-center text-[0.65rem] text-subtle">Código de demostración: no válido para acceso.</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-dashed border-line-strong px-5 py-4 text-sm">
        <span className="text-muted">Pagado con {BRAND_LABEL[order.payment.brand]} •••• {order.payment.last4} <span className="text-subtle">(prueba)</span></span>
        <span className="text-lg font-extrabold tabular-nums">{money(order.total)}</span>
      </div>
    </article>
  );
}
