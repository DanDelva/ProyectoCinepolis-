import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../hooks/useOrder';
import { MAX_TICKETS, SERVICE_FEE_PER_TICKET, clampTickets, ticketTypeRestriction, totalTickets } from '../../domain/pricing';
import { QuantityStepper, InfoTip, Notice } from '../../components/ui/Misc';
import { PromotionsPanel } from '../../components/checkout/PromotionsPanel';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { money, plural, cn } from '../../lib/format';
import { time12 } from '../../lib/dates';
import { FORMATS, LANGUAGES } from '../../data/glossary';
import type { TicketTypeId } from '../../domain/types';

/**
 * Paso 3 (corrige Obs. 2 y H-02): los tipos de boleto y sus precios son lo primero que se ve,
 * con + / −, subtotal en vivo y el cargo por servicio visible desde aquí (H-01).
 */
export default function StepBoletos() {
  const nav = useNavigate();
  const { checkout: c, movie, cinema, totals } = useOrder();
  const st = c.showtime!;
  const maxTotal = Math.min(MAX_TICKETS, st.seatsAvailable);
  const count = totalTickets(c.tickets);

  const change = (id: TicketTypeId, n: number) => c.setTickets(clampTickets({ ...c.tickets, [id]: n }, maxTotal));

  useFlowAction({
    label: count > 0 ? `Elegir ${count === 1 ? 'asiento' : `${count} asientos`}` : 'Elegir asientos',
    disabled: count === 0,
    hint: count === 0 ? 'Agrega al menos 1 boleto para continuar.' : null,
    onClick: () => nav('/comprar/asientos'),
  });

  return (
    <section aria-labelledby="h-bol" className="space-y-5">
      <div>
        <h1 id="h-bol" className="text-2xl font-extrabold tracking-tight">¿Cuántos boletos necesitas?</h1>
        <p className="mt-1 text-sm text-muted">{movie?.title} · {cinema?.name} · {time12(new Date(st.startsAt))} · {FORMATS[st.format].label} {LANGUAGES[st.language].label}</p>
      </div>

      <ul className="space-y-3" aria-label="Tipos de boleto">
        {totals.ticketTypes.map((t) => {
          const qty = c.tickets[t.id];
          const restriction = movie ? ticketTypeRestriction(t.id, movie) : null;
          const atMax = count >= maxTotal;
          return (
            <li key={t.id} className={cn('surface grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-3 p-4 transition-colors sm:grid-cols-[1fr_auto_auto]', qty > 0 && 'border-brand-500/70 bg-brand-500/[0.07]', restriction && 'opacity-80')}>
              <div className="min-w-0">
                <p className="text-base font-bold">{t.label}</p>
                <p className="text-xs text-muted">{t.description}</p>
                {restriction && <p className="mt-1 text-xs font-semibold text-warn-400">{restriction}</p>}
              </div>
              <div className="text-right">
                <p className="text-lg font-extrabold tabular-nums">{money(t.price)}</p>
                <p className="text-[0.7rem] text-subtle">por boleto</p>
              </div>
              <div className="col-span-2 flex items-center justify-between gap-3 border-t border-line pt-3 sm:col-span-1 sm:border-0 sm:pt-0">
                <span className="text-sm text-muted tabular-nums sm:hidden">{qty > 0 ? `Subtotal ${money(t.price * qty)}` : ''}</span>
                <QuantityStepper value={qty} max={qty + (atMax ? 0 : maxTotal - count)} onChange={(n) => change(t.id, n)} label={`boleto ${t.label}`} disabledReason={restriction} />
              </div>
            </li>
          );
        })}
      </ul>

      {count >= maxTotal && (
        <Notice tone="info">{maxTotal < MAX_TICKETS ? `Sólo quedan ${plural(maxTotal, 'lugar')} disponibles en esta función.` : `Puedes comprar hasta ${MAX_TICKETS} boletos por compra.`}</Notice>
      )}

      <div className="surface p-4" aria-live="polite">
        <dl className="space-y-1.5 text-sm">
          <div className="flex justify-between"><dt className="text-muted">{count > 0 ? plural(count, 'boleto') : 'Boletos'}</dt><dd className="tabular-nums">{money(totals.ticketsSubtotal)}</dd></div>
          <div className="flex justify-between">
            <dt className="flex items-center gap-1 text-muted">Cargo por servicio {count > 0 && `(${count} × ${money(SERVICE_FEE_PER_TICKET)})`}
              <InfoTip label="¿Qué es el cargo por servicio?">Se cobra {money(SERVICE_FEE_PER_TICKET)} por cada boleto comprado en línea. Te lo mostramos desde ahora para que el total no cambie al final.</InfoTip>
            </dt>
            <dd className="tabular-nums">{money(totals.serviceFee)}</dd>
          </div>
          {totals.discounts.map((d) => <div key={d.promoId} className="flex justify-between text-ok-400"><dt>{d.label}</dt><dd className="tabular-nums">−{money(d.amount)}</dd></div>)}
          <div className="flex items-baseline justify-between border-t border-line pt-2"><dt className="font-bold">Total de boletos</dt><dd className="text-xl font-extrabold tabular-nums">{money(totals.ticketsSubtotal + totals.serviceFee - totals.discounts.filter((d) => d.promoId !== c.foodPromoId).reduce((s, d) => s + d.amount, 0))}</dd></div>
        </dl>
      </div>

      <PromotionsPanel kind="tickets" />
    </section>
  );
}
