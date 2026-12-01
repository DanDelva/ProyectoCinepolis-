import { useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../hooks/useOrder';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { Button } from '../../components/ui/Button';
import { InfoTip, Notice } from '../../components/ui/Misc';
import { Icon } from '../../components/ui/Icon';
import { BRAND_LABEL, cardBrand, digitsOnly, expiryError, formatCardNumber, formatExpiry, last4, luhn, TEST_CARDS } from '../../lib/card';
import { money, cn } from '../../lib/format';
import { now, nowMs } from '../../lib/clock';
import { chargeSandbox } from '../../services/payments';
import { api, ApiError } from '../../services/api';
import { useOrders, type DemoOrder } from '../../store/orders';
import { useAccount } from '../../store/account';
import { computeTotals } from '../../domain/order';
import { useUi } from '../../store/ui';
import type { CardBrand } from '../../domain/types';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const DOMAIN_FIXES: Record<string, string> = { 'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmail.con': 'gmail.com', 'hotmial.com': 'hotmail.com', 'hotmail.con': 'hotmail.com', 'outlok.com': 'outlook.com', 'yahoo.con': 'yahoo.com' };

function newKey() {
  return `idem_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Paso 7. Pago en ENTORNO DE PRUEBA: validaciones claras, total definitivo visible,
 * indicador de procesamiento y prevención de doble cobro (botón bloqueado + llave de idempotencia).
 */
export default function StepPago() {
  const nav = useNavigate();
  const account = useAccount((s) => s.account);
  const addPoints = useAccount((s) => s.addPoints);
  const addOrder = useOrders((s) => s.add);
  const openDemo = useUi((s) => s.setDemoPanel);

  const [first, setFirst] = useState(account?.name.split(' ')[0] ?? '');
  const [last, setLast] = useState(account?.name.split(' ').slice(1).join(' ') ?? '');
  const [email, setEmail] = useState(account?.email ?? '');
  const [card, setCard] = useState('');
  const [holder, setHolder] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<'idle' | 'processing' | 'error'>('idle');
  const [payError, setPayError] = useState<{ title: string; body: string } | null>(null);
  const keyRef = useRef<string>(newKey());
  const inFlight = useRef(false);

  const brand: CardBrand | null = digitsOnly(card).length >= 2 ? cardBrand(card) : null;
  const { checkout: c, movie, cinema, totals } = useOrder(digitsOnly(card).length >= 6 ? brand : null);
  const promoEval = c.ticketPromo ? totals.promoEvaluations[c.ticketPromo.id] : null;
  const promoInvalid = promoEval?.state === 'invalid';

  const domain = email.split('@')[1]?.toLowerCase();
  const suggestion = domain && DOMAIN_FIXES[domain] ? `${email.split('@')[0]}@${DOMAIN_FIXES[domain]}` : null;

  const errors = useMemo(() => ({
    first: first.trim().length < 2 ? 'Escribe tu nombre.' : null,
    last: last.trim().length < 2 ? 'Escribe tu apellido.' : null,
    email: !EMAIL_RE.test(email.trim()) ? 'Escribe un correo válido. Ahí te enviaremos tu boleto.' : null,
    card: !luhn(card) ? 'Revisa el número de tarjeta: parece incompleto o tiene un error.' : null,
    holder: holder.trim().length < 3 ? 'Escribe el nombre como aparece en la tarjeta.' : null,
    exp: expiryError(exp, now()),
    cvv: !new RegExp(`^\\d{${brand === 'amex' ? 4 : 3}}$`).test(cvv) ? `Escribe los ${brand === 'amex' ? 4 : 3} dígitos de seguridad.` : null,
  }), [first, last, email, card, holder, exp, cvv, brand]);
  const firstError = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k]);
  const show = (k: keyof typeof errors) => (touched[k] || submitted) && errors[k];
  const blur = (k: string) => () => setTouched((t) => ({ ...t, [k]: true }));

  const pay = async () => {
    if (inFlight.current || status === 'processing') return; // prevención de doble clic
    setSubmitted(true);
    setPayError(null);
    if (firstError) {
      document.getElementById(`f-${firstError}`)?.focus();
      return;
    }
    if (promoInvalid) return;
    if (!c.hold || c.hold.expiresAt <= nowMs()) return; // el layout muestra el diálogo de apartado vencido
    inFlight.current = true;
    setStatus('processing');
    const finalTotals = computeTotals({ showtime: c.showtime, movie: movie ?? null, tickets: c.tickets, food: c.food, ticketPromo: c.ticketPromo, foodPromoId: c.foodPromoId, account, cardBrand: cardBrand(card) });
    try {
      const existing = useOrders.getState().byKey(keyRef.current);
      if (existing) { nav(`/orden/${existing.id}`, { replace: true }); return; }
      await chargeSandbox({ idempotencyKey: keyRef.current, amount: finalTotals.total, cardNumber: card });
      const st = c.showtime!;
      const order: DemoOrder = {
        id: `CX-${Date.now().toString(36).toUpperCase().slice(-6)}${Math.floor(Math.random() * 90 + 10)}`,
        idempotencyKey: keyRef.current,
        createdAt: Date.now(),
        movie: { id: movie!.id, title: movie!.title, rating: movie!.rating, durationMin: movie!.durationMin },
        cinema: { id: cinema!.id, name: cinema!.name, address: cinema!.address, city: cinema!.city },
        showtime: { id: st.id, startsAt: st.startsAt, format: st.format, language: st.language, roomType: st.roomType, room: st.room },
        tickets: finalTotals.ticketLines.map((l) => ({ label: l.type.label, qty: l.qty, unitPrice: l.type.price })),
        seats: [...c.seats],
        food: finalTotals.foodLines.map((l) => ({ name: l.product.name, variant: l.variantLabel, qty: l.qty, subtotal: l.subtotal })),
        discounts: finalTotals.discounts.map((d) => ({ label: d.label, amount: d.amount })),
        ticketsSubtotal: finalTotals.ticketsSubtotal,
        foodSubtotal: finalTotals.foodSubtotal,
        serviceFee: finalTotals.serviceFee,
        total: finalTotals.total,
        buyer: { name: `${first.trim()} ${last.trim()}`, email: email.trim() },
        payment: { brand: cardBrand(card), last4: last4(card) },
        pointsEarned: finalTotals.pointsToEarn,
        demo: true,
      };
      addOrder(order);
      api.commitSeats(st.id, c.seats);
      if (order.pointsEarned) addPoints(order.pointsEarned);
      // El carrito se vacía en la confirmación, después de salir del flujo (evita que la guarda redirija).
      nav(`/orden/${order.id}`, { replace: true, state: { fresh: true } });
    } catch (e) {
      const err = e as ApiError;
      setStatus('error');
      if (err.code === 'declined') setPayError({ title: 'El banco rechazó el pago', body: `${err.message} No se realizó ningún cargo. Prueba con otra tarjeta.` });
      else if (err.code === 'network') setPayError({ title: 'Se perdió la conexión', body: `${err.message} No se realizó ningún cargo. Puedes reintentar con seguridad: no se cobrará dos veces.` });
      else setPayError({ title: 'No pudimos procesar el pago', body: err.message });
    } finally {
      inFlight.current = false;
      setStatus((s) => (s === 'processing' ? 'idle' : s));
    }
  };

  const processing = status === 'processing';
  useFlowAction({
    label: processing ? 'Procesando pago…' : `Pagar ${money(totals.total)}`,
    loading: processing,
    disabled: promoInvalid,
    hint: promoInvalid ? 'Resuelve la promoción no válida para continuar.' : null,
    onClick: pay,
  });

  const field = (k: keyof typeof errors, label: string, input: React.ReactNode, help?: React.ReactNode) => (
    <div>
      <div className="flex items-center gap-1"><label className="label" htmlFor={`f-${k}`}>{label}</label>{help && <span className="mb-1.5">{help}</span>}</div>
      {input}
      {show(k) && <p id={`err-${k}`} className="mt-1 text-xs font-semibold text-bad-400">{errors[k]}</p>}
    </div>
  );

  return (
    <div className="relative space-y-5">
      <h1 className="text-2xl font-extrabold tracking-tight">Pago</h1>
      <Notice tone="warn" title="Entorno de prueba">
        No se realizará ningún cargo real. Usa una tarjeta de prueba, por ejemplo <code className="font-mono text-fg">4242 4242 4242 4242</code>. <button type="button" onClick={() => openDemo(true)} className="font-semibold text-brand-300 underline">Ver tarjetas de prueba</button>. No captures datos de una tarjeta real.
      </Notice>

      <fieldset disabled={processing} className="surface space-y-4 p-4 sm:p-5">
        <legend className="sr-only">Datos del comprador</legend>
        <h2 className="text-base font-bold">Tus datos</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {field('first', 'Nombre', <input id="f-first" className="field" autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} onBlur={blur('first')} aria-invalid={!!show('first')} aria-describedby="err-first" />)}
          {field('last', 'Apellido', <input id="f-last" className="field" autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} onBlur={blur('last')} aria-invalid={!!show('last')} aria-describedby="err-last" />)}
        </div>
        {field('email', 'Correo electrónico', <input id="f-email" className="field" type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} onBlur={blur('email')} aria-invalid={!!show('email')} aria-describedby="err-email" />,
          <InfoTip label="¿Para qué usamos tu correo?">Para enviarte la confirmación y tu código de acceso. No lo usamos para publicidad sin tu permiso.</InfoTip>)}
        {suggestion && <p className="-mt-2 text-xs text-warn-400">¿Quisiste decir <button type="button" className="font-semibold underline" onClick={() => setEmail(suggestion)}>{suggestion}</button>?</p>}
        {!account && <p className="text-xs text-subtle">Compras como invitado. No necesitas cuenta.</p>}
      </fieldset>

      <fieldset disabled={processing} className="surface space-y-4 p-4 sm:p-5">
        <legend className="sr-only">Método de pago</legend>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Tarjeta de crédito o débito</h2>
          <span className="flex items-center gap-1 text-xs text-subtle"><Icon name="lock" size={14} /> Datos protegidos</span>
        </div>
        {field('card', 'Número de tarjeta', (
          <div className="relative">
            <input id="f-card" className="field pr-28 font-mono tracking-wider" inputMode="numeric" autoComplete="cc-number" placeholder="0000 0000 0000 0000" value={card}
              onChange={(e) => setCard(formatCardNumber(e.target.value))} onBlur={blur('card')} aria-invalid={!!show('card')} aria-describedby="err-card" />
            {brand && brand !== 'desconocida' && <span className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md bg-ink-700 px-2 py-0.5 text-xs font-bold">{BRAND_LABEL[brand]}</span>}
          </div>
        ))}
        {field('holder', 'Nombre en la tarjeta', <input id="f-holder" className="field uppercase" autoComplete="cc-name" value={holder} onChange={(e) => setHolder(e.target.value)} onBlur={blur('holder')} aria-invalid={!!show('holder')} aria-describedby="err-holder" />)}
        <div className="grid grid-cols-2 gap-4">
          {field('exp', 'Vencimiento', <input id="f-exp" className="field font-mono" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={exp} onChange={(e) => setExp(formatExpiry(e.target.value))} onBlur={blur('exp')} aria-invalid={!!show('exp')} aria-describedby="err-exp" />)}
          {field('cvv', 'Código de seguridad', <input id="f-cvv" className="field font-mono" inputMode="numeric" autoComplete="cc-csc" placeholder={brand === 'amex' ? '0000' : '000'} maxLength={4} value={cvv} onChange={(e) => setCvv(digitsOnly(e.target.value))} onBlur={blur('cvv')} aria-invalid={!!show('cvv')} aria-describedby="err-cvv" />,
            <InfoTip label="¿Dónde está el código de seguridad?" align="right">Son los 3 dígitos al reverso de tu tarjeta (4 al frente en American Express).</InfoTip>)}
        </div>
        <p className="text-xs text-subtle">En producción también estarían PayPal, Click to Pay y Aplazo. En esta demostración sólo se integra el pago con tarjeta de prueba.</p>
      </fieldset>

      {promoInvalid && promoEval && (
        <Notice tone="bad" title="Promoción no válida" action={<><Button size="sm" variant="secondary" onClick={() => c.removeTicketPromo()}>Quitar promoción ({money(totals.total)} → sin descuento)</Button><Button size="sm" variant="ghost" onClick={() => document.getElementById('f-card')?.focus()}>Cambiar tarjeta</Button></>}>
          {promoEval.reason}
        </Notice>
      )}
      {payError && <Notice tone="bad" title={payError.title} action={<Button size="sm" icon="refresh" onClick={pay}>Reintentar pago</Button>}>{payError.body}</Notice>}
      {submitted && firstError && <Notice tone="warn">Revisa los campos marcados en rojo para continuar.</Notice>}

      <div className="surface flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm text-muted">Total definitivo</p>
          <p className="text-2xl font-extrabold tabular-nums">{money(totals.total)}</p>
          {totals.discounts.length > 0 && <p className="text-xs text-ok-400">Incluye {totals.discounts.map((d) => `${d.label} (−${money(d.amount)})`).join(', ')}</p>}
        </div>
        <div className="hidden lg:block"><Button size="lg" loading={processing} disabled={promoInvalid} onClick={pay} icon="lock">{processing ? 'Procesando…' : `Pagar ${money(totals.total)}`}</Button></div>
      </div>
      <p className="text-xs text-subtle">Al pagar aceptas los términos de compra. Los boletos no son reembolsables salvo cancelación de la función. Tarjetas de prueba disponibles: {TEST_CARDS.map((t) => t.number).join(' · ')}.</p>

      {processing && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-ink-950/80 backdrop-blur-sm" role="alertdialog" aria-modal="true" aria-labelledby="proc-t">
          <div className="surface mx-4 max-w-sm p-6 text-center animate-fade-up">
            <span className={cn('mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-500/15 text-brand-300')}><svg className="animate-spin" width="28" height="28" viewBox="0 0 24 24"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" /><path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg></span>
            <p id="proc-t" className="mt-4 text-lg font-bold">Procesando tu pago de prueba…</p>
            <p className="mt-1 text-sm text-muted">No cierres ni recargues esta página. Sólo se procesará una vez.</p>
          </div>
        </div>
      )}
    </div>
  );
}
