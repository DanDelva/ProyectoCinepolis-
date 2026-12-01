import { useNavigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { useOrder } from '../../hooks/useOrder';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { HoldTimer } from '../../components/checkout/CartSummary';
import { Poster } from '../../components/movies/Poster';
import { RatingBadge } from '../../components/movies/Badges';
import { FORMATS, LANGUAGES, ROOM_TYPES } from '../../data/glossary';
import { friendlyDate, time12, duration } from '../../lib/dates';
import { money } from '../../lib/format';
import { nowMs } from '../../lib/clock';
import { SERVICE_FEE_PER_TICKET } from '../../domain/pricing';
import { InfoTip } from '../../components/ui/Misc';
import { PROMOTIONS } from '../../data/promotions';
import type { StepId } from '../../components/checkout/flow';

function Block({ title, edit, children }: { title: string; edit?: StepId; children: ReactNode }) {
  const nav = useNavigate();
  return (
    <section className="surface p-4 sm:p-5">
      <div className="mb-2 flex items-center justify-between">
        <h2 className="text-xs font-bold uppercase tracking-wider text-subtle">{title}</h2>
        {edit && <button type="button" onClick={() => nav(`/comprar/${edit}`)} className="text-sm font-semibold text-brand-300 hover:underline" aria-label={`Editar ${title.toLowerCase()}`}>Editar</button>}
      </div>
      {children}
    </section>
  );
}

/** Paso 6. Revisión completa antes de pagar: todo visible, todo editable, sin cargos ocultos. */
export default function StepRevision() {
  const nav = useNavigate();
  const { checkout: c, movie, cinema, totals } = useOrder();
  const st = c.showtime!;
  const ticketPromo = c.ticketPromo ? PROMOTIONS.find((p) => p.id === c.ticketPromo!.id) : null;
  const tEval = c.ticketPromo ? totals.promoEvaluations[c.ticketPromo.id] : null;

  useFlowAction({ label: `Ir a pagar ${money(totals.total)}`, onClick: () => nav('/comprar/pago') });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">Revisa tu compra</h1>
        {c.hold && <HoldTimer expiresAt={c.hold.expiresAt} />}
      </div>

      <Block title="Película" edit="pelicula">
        <div className="flex gap-3">
          {movie && <Poster movie={movie} showTitle={false} className="w-14 shrink-0 rounded-lg" />}
          <div><p className="font-bold">{movie?.title}</p><p className="mt-1 flex items-center gap-2 text-xs text-muted">{movie && <RatingBadge rating={movie.rating} withLabel />} · {movie && duration(movie.durationMin)}</p></div>
        </div>
      </Block>

      <Block title="Función" edit="funcion">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
          <div><dt className="text-subtle">Cine</dt><dd className="font-semibold">{cinema?.name}</dd></div>
          <div><dt className="text-subtle">Fecha</dt><dd className="font-semibold">{friendlyDate(new Date(st.startsAt), new Date(nowMs()))}</dd></div>
          <div><dt className="text-subtle">Hora</dt><dd className="font-semibold">{time12(new Date(st.startsAt))}</dd></div>
          <div><dt className="text-subtle">Sala</dt><dd className="font-semibold">{st.room}{st.roomType !== 'TRADICIONAL' ? ` · ${ROOM_TYPES[st.roomType].label}` : ''}</dd></div>
          <div><dt className="text-subtle">Formato</dt><dd className="font-semibold">{FORMATS[st.format].label}</dd></div>
          <div><dt className="text-subtle">Idioma</dt><dd className="font-semibold">{LANGUAGES[st.language].label}</dd></div>
        </dl>
      </Block>

      <div className="grid gap-4 sm:grid-cols-2">
        <Block title="Boletos" edit="boletos">
          <ul className="space-y-1 text-sm">{totals.ticketLines.map((l) => <li key={l.type.id} className="flex justify-between"><span>{l.qty} × {l.type.label} <span className="text-subtle">({money(l.type.price)})</span></span><span className="tabular-nums">{money(l.subtotal)}</span></li>)}</ul>
        </Block>
        <Block title="Asientos" edit="asientos">
          <p className="text-sm font-semibold">{c.seats.join(', ')}</p>
          <p className="text-xs text-muted">Sala {st.room}</p>
        </Block>
      </div>

      <Block title="Alimentos" edit="alimentos">
        {totals.foodLines.length === 0 ? <p className="text-sm text-muted">Sin alimentos. <button type="button" className="font-semibold text-brand-300 underline" onClick={() => nav('/comprar/alimentos')}>Agregar</button></p> : (
          <ul className="space-y-1 text-sm">{totals.foodLines.map((l) => <li key={l.key} className="flex justify-between"><span>{l.qty} × {l.product.name}{l.product.variants.length > 1 ? ` (${l.variantLabel})` : ''}</span><span className="tabular-nums">{money(l.subtotal)}</span></li>)}</ul>
        )}
      </Block>

      <Block title="Promociones" edit="boletos">
        {ticketPromo || c.foodPromoId ? (
          <ul className="space-y-1 text-sm">
            {ticketPromo && tEval && <li><span className="font-semibold">{ticketPromo.name}:</span> <span className={tEval.state === 'applied' ? 'text-ok-400' : 'text-bad-400'}>{tEval.reason}</span></li>}
            {c.foodPromoId && <li><span className="font-semibold">{PROMOTIONS.find((p) => p.id === c.foodPromoId)?.name}:</span> <span className="text-muted">{totals.promoEvaluations[c.foodPromoId].reason}</span></li>}
          </ul>
        ) : <p className="text-sm text-muted">No aplicaste promociones.</p>}
      </Block>

      <section className="surface p-4 sm:p-5" aria-label="Desglose del total">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">Boletos</dt><dd className="tabular-nums">{money(totals.ticketsSubtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted">Alimentos</dt><dd className="tabular-nums">{money(totals.foodSubtotal)}</dd></div>
          <div className="flex justify-between"><dt className="flex items-center gap-1 text-muted">Cargo por servicio ({totals.ticketCount} × {money(SERVICE_FEE_PER_TICKET)}) <InfoTip label="¿Qué es el cargo por servicio?">Cargo por boleto por la compra en línea. No hay otros cargos adicionales.</InfoTip></dt><dd className="tabular-nums">{money(totals.serviceFee)}</dd></div>
          {totals.discounts.map((d) => <div key={d.promoId} className="flex justify-between text-ok-400"><dt>Descuento {d.label}</dt><dd className="tabular-nums">−{money(d.amount)}</dd></div>)}
          <div className="flex items-baseline justify-between border-t border-line pt-3"><dt className="text-base font-bold">Total a pagar</dt><dd className="text-2xl font-extrabold tabular-nums">{money(totals.total)}</dd></div>
        </dl>
        <p className="mt-3 text-xs text-subtle">El total incluye IVA y todos los cargos. No se agregarán costos en el siguiente paso.</p>
      </section>
    </div>
  );
}
