import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useOrder } from '../../hooks/useOrder';
import { Poster } from '../movies/Poster';
import { RatingBadge } from '../movies/Badges';
import { FORMATS, LANGUAGES, ROOM_TYPES } from '../../data/glossary';
import { friendlyDate, mmss, time12 } from '../../lib/dates';
import { money, plural, cn } from '../../lib/format';
import { Icon } from '../ui/Icon';
import { InfoTip } from '../ui/Misc';
import { SERVICE_FEE_PER_TICKET } from '../../domain/pricing';
import { nowMs } from '../../lib/clock';
import type { StepId } from './flow';

export function HoldTimer({ expiresAt, className }: { expiresAt: number; className?: string }) {
  const [t, setT] = useState(nowMs());
  useEffect(() => { const id = window.setInterval(() => setT(nowMs()), 1000); return () => window.clearInterval(id); }, []);
  const left = expiresAt - t;
  const urgent = left < 2 * 60_000;
  if (left <= 0) return <p className={cn('flex items-center gap-2 text-sm font-semibold text-bad-400', className)}><Icon name="clock" size={16} /> El apartado de tus asientos terminó</p>;
  return (
    <p className={cn('flex items-center gap-2 text-sm', urgent ? 'font-semibold text-warn-400' : 'text-muted', className)} role="timer" aria-live={urgent ? 'polite' : 'off'}>
      <Icon name="clock" size={16} />
      Asientos apartados por <span className="font-bold tabular-nums text-fg">{mmss(left)}</span>
      <InfoTip label="¿Qué significa el apartado?" align="right">Guardamos tus asientos 10 minutos para que nadie más los tome mientras terminas tu compra. Si el tiempo se acaba, podrás volver a elegirlos.</InfoTip>
    </p>
  );
}

function Edit({ to, label }: { to: StepId; label: string }) {
  const nav = useNavigate();
  return (
    <button type="button" onClick={() => nav(`/comprar/${to}`)} className="text-xs font-semibold text-brand-300 hover:underline" aria-label={label}>Editar</button>
  );
}

/**
 * Carrito: misma información y mismo total en cada paso.
 * Muestra SIEMPRE el cargo por servicio (corrige H-01).
 */
export function CartSummary({ step, compact }: { step: StepId; compact?: boolean }) {
  const { checkout: c, movie, cinema, totals } = useOrder();
  const st = c.showtime;
  const ref = new Date(nowMs());
  const seatsEditable = ['asientos', 'alimentos', 'revision'].includes(step);

  return (
    <div className="space-y-4 text-sm">
      {movie ? (
        <div className="flex gap-3">
          <Poster movie={movie} showTitle={false} className="w-14 shrink-0 rounded-lg" />
          <div className="min-w-0">
            <p className="font-bold leading-tight">{movie.title}</p>
            <p className="mt-1 flex items-center gap-2 text-xs text-muted"><RatingBadge rating={movie.rating} withLabel /></p>
          </div>
        </div>
      ) : <p className="text-muted">Aún no eliges película.</p>}

      {st && cinema && (
        <div className="rounded-xl bg-ink-850 p-3">
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <p className="font-semibold">{cinema.name}</p>
              <p className="text-muted">{friendlyDate(new Date(st.startsAt), ref)}</p>
              <p className="text-lg font-bold">{time12(new Date(st.startsAt))}</p>
              <p className="text-xs text-muted">{FORMATS[st.format].label} · {LANGUAGES[st.language].label} · Sala {st.room}{st.roomType !== 'TRADICIONAL' ? ` ${ROOM_TYPES[st.roomType].label}` : ''}</p>
            </div>
            {step !== 'funcion' && <Edit to="funcion" label="Cambiar cine u horario" />}
          </div>
        </div>
      )}

      {totals.ticketCount > 0 && (
        <div>
          <div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-subtle">Boletos</p>{step !== 'boletos' && <Edit to="boletos" label="Editar boletos" />}</div>
          <ul className="mt-1.5 space-y-1">
            {totals.ticketLines.map((l) => (
              <li key={l.type.id} className="flex justify-between gap-2"><span>{l.qty} × {l.type.label}</span><span className="tabular-nums">{money(l.subtotal)}</span></li>
            ))}
          </ul>
        </div>
      )}

      {c.seats.length > 0 && (
        <div>
          <div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-subtle">Asientos</p>{step !== 'asientos' && <Edit to="asientos" label="Cambiar asientos" />}</div>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {c.seats.map((s) => (
              <li key={s} className="flex items-center gap-1 rounded-lg bg-brand-500/15 py-1 pr-1 pl-2 text-xs font-bold text-brand-300">
                Fila {s.match(/^[A-Z]+/)?.[0]} · {s.replace(/^[A-Z]+/, '')}
                {seatsEditable && (
                  <button type="button" onClick={() => c.removeSeat(s)} className="grid h-5 w-5 place-items-center rounded hover:bg-brand-500/30" aria-label={`Quitar asiento ${s}`}><Icon name="x" size={12} /></button>
                )}
              </li>
            ))}
          </ul>
          {c.seats.length < totals.ticketCount && <p className="mt-1 text-xs text-warn-400">Falta {plural(totals.ticketCount - c.seats.length, 'asiento')} por elegir.</p>}
        </div>
      )}

      {totals.foodLines.length > 0 && (
        <div>
          <div className="flex items-center justify-between"><p className="text-xs font-bold uppercase tracking-wider text-subtle">Alimentos</p>{step !== 'alimentos' && <Edit to="alimentos" label="Editar alimentos" />}</div>
          <ul className="mt-1.5 space-y-1">
            {totals.foodLines.map((l) => (
              <li key={l.key} className="flex items-center justify-between gap-2">
                <span className="min-w-0 truncate">{l.qty} × {l.product.name}{l.product.variants.length > 1 ? ` (${l.variantLabel})` : ''}</span>
                <span className="flex items-center gap-1 tabular-nums">{money(l.subtotal)}
                  <button type="button" onClick={() => c.setFoodQty(l.key, 0)} className="grid h-6 w-6 place-items-center rounded text-subtle hover:bg-ink-700 hover:text-bad-400" aria-label={`Eliminar ${l.product.name}`}><Icon name="trash" size={14} /></button>
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {(totals.ticketCount > 0 || totals.foodLines.length > 0) && (
        <dl className={cn('space-y-1.5 border-t border-line pt-3', compact && 'text-[0.82rem]')}>
          {totals.ticketCount > 0 && <div className="flex justify-between"><dt className="text-muted">Boletos</dt><dd className="tabular-nums">{money(totals.ticketsSubtotal)}</dd></div>}
          {totals.foodSubtotal > 0 && <div className="flex justify-between"><dt className="text-muted">Alimentos</dt><dd className="tabular-nums">{money(totals.foodSubtotal)}</dd></div>}
          {totals.ticketCount > 0 && (
            <div className="flex justify-between">
              <dt className="flex items-center gap-1 text-muted">Cargo por servicio
                <InfoTip label="¿Qué es el cargo por servicio?">Es un cargo de {money(SERVICE_FEE_PER_TICKET)} por boleto por comprar en línea. Ya está incluido en el total que ves: no se agregan costos al final.</InfoTip>
              </dt>
              <dd className="tabular-nums">{money(totals.serviceFee)}</dd>
            </div>
          )}
          {totals.discounts.map((d) => (
            <div key={d.promoId} className="flex justify-between text-ok-400"><dt>{d.label}</dt><dd className="tabular-nums">−{money(d.amount)}</dd></div>
          ))}
          <div className="flex items-baseline justify-between border-t border-line pt-2">
            <dt className="font-bold">Total</dt>
            <dd className="text-xl font-extrabold tabular-nums" aria-live="polite">{money(totals.total)}</dd>
          </div>
          {totals.pointsToEarn > 0 && <p className="text-xs text-club-400">Acumularás {totals.pointsToEarn} puntos Club Cinépolis.</p>}
        </dl>
      )}

      {c.hold && c.seats.length > 0 && step !== 'asientos' && <HoldTimer expiresAt={c.hold.expiresAt} />}
    </div>
  );
}
