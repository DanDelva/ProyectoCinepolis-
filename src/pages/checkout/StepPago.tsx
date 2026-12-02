import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOrder } from '../../hooks/useOrder';
import { useFlowAction } from '../../components/checkout/FlowAction';
import { Button } from '../../components/ui/Button';
import { InfoTip, Notice } from '../../components/ui/Misc';
import { Icon } from '../../components/ui/Icon';
import { BRAND_LABEL, cardBrand, cardLength, cardNumberError, digitsOnly, expiryError, formatCardNumber, formatExpiry, last4, TEST_CARDS } from '../../lib/card';
import { emailError, suggestEmail } from '../../lib/email';
import { haptic } from '../../lib/haptics';
import { CardPreview } from '../../components/checkout/CardPreview';
import { PaymentOverlay } from '../../components/checkout/PaymentOverlay';
import { money, cn } from '../../lib/format';
import { now, nowMs } from '../../lib/clock';
import { chargeSandbox } from '../../services/payments';
import { api, ApiError } from '../../services/api';
import { useOrders, type DemoOrder } from '../../store/orders';
import { useAccount } from '../../store/account';
import { computeTotals, pointsFor } from '../../domain/order';
import { useBuyer } from '../../store/buyer';
import { LoginDialog } from '../../components/club/LoginDialog';
import { useUi } from '../../store/ui';
import type { CardBrand } from '../../domain/types';

function reducedMotion() {
  try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; }
}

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

  const signOut = useAccount((s) => s.signOut);
  const saved = useBuyer((s) => s.saved);
  const [first, setFirst] = useState(account?.name.split(' ')[0] ?? saved?.first ?? '');
  const [last, setLast] = useState(account?.name.split(' ').slice(1).join(' ') ?? saved?.last ?? '');
  const [email, setEmail] = useState(account?.email ?? saved?.email ?? '');
  const [remember, setRemember] = useState(!!saved);
  const [loginOpen, setLoginOpen] = useState(false);
  const [editContact, setEditContact] = useState(false);
  const [card, setCard] = useState('');
  const [holder, setHolder] = useState('');
  const [exp, setExp] = useState('');
  const [cvv, setCvv] = useState('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [submitted, setSubmitted] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [status, setStatus] = useState<'idle' | 'processing' | 'success' | 'error'>('idle');
  const [focus, setFocus] = useState<string | null>(null);
  const [procStep, setProcStep] = useState(0);
  const [approved, setApproved] = useState<{ amount: number; card: string; authorization: string; redirectMs: number } | null>(null);
  const [payError, setPayError] = useState<{ title: string; body: string } | null>(null);
  const keyRef = useRef<string>(newKey());
  const inFlight = useRef(false);

  const brand: CardBrand | null = digitsOnly(card).length >= 2 ? cardBrand(card) : null;
  const { checkout: c, movie, cinema, totals } = useOrder(digitsOnly(card).length >= 6 ? brand : null);
  const promoEval = c.ticketPromo ? totals.promoEvaluations[c.ticketPromo.id] : null;
  const promoInvalid = promoEval?.state === 'invalid';

  const suggestion = suggestEmail(email);
  const cardDigits = digitsOnly(card).length;
  const cardNeed = cardLength(brand ?? 'desconocida');

  // Si inicia sesión a mitad del pago, sus datos se llenan solos.
  const accountEmail = account?.email;
  useEffect(() => {
    if (!account) return;
    setFirst(account.name.split(' ')[0] ?? '');
    setLast(account.name.split(' ').slice(1).join(' '));
    setEmail(account.email);
    setEditContact(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountEmail]);

  // Avance visible de los pasos mientras el banco de prueba responde.
  useEffect(() => {
    if (status !== 'processing') return;
    setProcStep(0);
    const t = setTimeout(() => setProcStep(1), 550);
    return () => clearTimeout(t);
  }, [status]);

  const errors = useMemo(() => ({
    first: first.trim().length < 2 ? 'Escribe tu nombre.' : null,
    last: last.trim().length < 2 ? 'Escribe tu apellido.' : null,
    email: emailError(email),
    card: cardNumberError(card),
    holder: holder.trim().length < 3 ? 'Escribe el nombre como aparece en la tarjeta.' : null,
    exp: expiryError(exp, now()),
    cvv: !new RegExp(`^\\d{${brand === 'amex' ? 4 : 3}}$`).test(cvv) ? `Escribe los ${brand === 'amex' ? 4 : 3} dígitos de seguridad.` : null,
  }), [first, last, email, card, holder, exp, cvv, brand]);
  const firstError = (Object.keys(errors) as (keyof typeof errors)[]).find((k) => errors[k]);
  const show = (k: keyof typeof errors) => (touched[k] || submitted) && errors[k];
  const blur = (k: string) => () => { setTouched((t) => ({ ...t, [k]: true })); setFocus(null); };
  const onFocus = (k: string) => () => setFocus(k);

  const pay = async () => {
    if (inFlight.current || status === 'processing' || status === 'success') return; // prevención de doble clic
    setSubmitted(true);
    setAttempt((a) => a + 1);
    setPayError(null);
    if (firstError) {
      document.getElementById(`f-${firstError}`)?.focus();
      haptic([30, 40, 30]);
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
      const { authorization } = await chargeSandbox({ idempotencyKey: keyRef.current, amount: finalTotals.total, cardNumber: card });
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
      if (!account) {
        if (remember) useBuyer.getState().remember({ first: first.trim(), last: last.trim(), email: email.trim() });
        else useBuyer.getState().forget();
      }
      api.commitSeats(st.id, c.seats);
      if (order.pointsEarned) addPoints(order.pointsEarned);
      // Animación de «Pago aprobado» y después la confirmación. El carrito se vacía en la confirmación,
      // después de salir del flujo (evita que la guarda redirija).
      const redirectMs = reducedMotion() ? 900 : 2300;
      setApproved({ amount: order.total, card: `${BRAND_LABEL[order.payment.brand]} •••• ${order.payment.last4}`, authorization, redirectMs });
      setStatus('success');
      haptic([12, 60, 24]);
      setTimeout(() => nav(`/orden/${order.id}`, { replace: true, state: { fresh: true } }), redirectMs);
    } catch (e) {
      const err = e as ApiError;
      setStatus('error');
      haptic([30, 40, 30]);
      if (err.code === 'declined') setPayError({ title: 'El banco rechazó el pago', body: `${err.message} No se realizó ningún cargo. Prueba con otra tarjeta.` });
      else if (err.code === 'network') setPayError({ title: 'Se perdió la conexión', body: `${err.message} No se realizó ningún cargo. Puedes reintentar con seguridad: no se cobrará dos veces.` });
      else setPayError({ title: 'No pudimos procesar el pago', body: err.message });
    } finally {
      inFlight.current = false;
      setStatus((s) => (s === 'processing' ? 'idle' : s));
    }
  };

  const processing = status === 'processing';
  const locked = processing || status === 'success';
  useFlowAction({
    label: status === 'success' ? 'Pago aprobado' : processing ? 'Procesando pago…' : `Pagar ${money(totals.total)}`,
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

      <fieldset disabled={locked} className="surface space-y-4 p-4 sm:p-5">
        <legend className="sr-only">Datos del comprador</legend>
        <h2 className="text-base font-bold">Tus datos</h2>
        {!account ? (
          <div className="grid gap-2 sm:grid-cols-2" role="group" aria-label="¿Cómo quieres comprar?">
            <div className="flex items-start gap-3 rounded-xl border-2 border-brand-500 bg-brand-500/10 p-3">
              <Icon name="user" size={20} className="mt-0.5 shrink-0 text-brand-300" />
              <div>
                <p className="text-sm font-bold">Como invitado</p>
                <p className="text-xs text-muted">Sin registrarte. Sólo nombre y correo.</p>
              </div>
              <span className="ml-auto rounded-full bg-brand-500 px-2 py-0.5 text-[11px] font-bold text-white">Elegido</span>
            </div>
            <button type="button" onClick={() => setLoginOpen(true)} className="flex items-start gap-3 rounded-xl border border-line bg-ink-850 p-3 text-left hover:border-club-400">
              <Icon name="sparkles" size={20} className="mt-0.5 shrink-0 text-club-400" />
              <span>
                <span className="block text-sm font-bold">Con mi cuenta Club</span>
                <span className="block text-xs text-muted">Llena tus datos y suma <strong className="text-club-400">{pointsFor(totals.total)} puntos</strong>.</span>
              </span>
              <Icon name="chevron-right" size={18} className="ml-auto self-center text-subtle" />
            </button>
          </div>
        ) : !editContact ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-club-500/50 bg-club-500/10 p-3">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-club-500 font-bold text-white">{account.name.charAt(0).toUpperCase()}</span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold">Compras como {account.name}</p>
              <p className="truncate text-xs text-muted">{email} · Sumarás <strong className="text-club-400">{pointsFor(totals.total)} puntos</strong></p>
            </div>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => setEditContact(true)}>Cambiar datos</Button>
              <Button size="sm" variant="ghost" onClick={() => { signOut(); setFirst(''); setLast(''); setEmail(''); }}>Comprar como invitado</Button>
            </div>
          </div>
        ) : null}
        {!account && saved && first === saved.first && email === saved.email && (
          <p className="flex flex-wrap items-center gap-x-2 text-xs text-ok-400"><Icon name="check" size={14} /> Usamos los datos que guardaste en este dispositivo.
            <button type="button" className="font-semibold text-brand-300 underline" onClick={() => { useBuyer.getState().forget(); setRemember(false); setFirst(''); setLast(''); setEmail(''); }}>Borrarlos</button></p>
        )}
        {(!account || editContact || !!(errors.first || errors.last || errors.email)) && (
          <>
          <div className="grid gap-4 sm:grid-cols-2">
            {field('first', 'Nombre', <input id="f-first" className="field" autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} onBlur={blur('first')} aria-invalid={!!show('first')} aria-describedby="err-first" />)}
            {field('last', 'Apellido', <input id="f-last" className="field" autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} onBlur={blur('last')} aria-invalid={!!show('last')} aria-describedby="err-last" />)}
          </div>
          {field('email', 'Correo electrónico', (
            <div className="relative">
              <input id="f-email" className={cn('field pr-10', show('email') && 'border-bad-400', !errors.email && 'border-ok-500/70')} type="email" inputMode="email" autoComplete="email" autoCapitalize="none" spellCheck={false} placeholder="nombre@correo.com" value={email}
                onChange={(e) => setEmail(e.target.value.replace(/\s/g, ''))} onBlur={blur('email')} aria-invalid={!!show('email')} aria-describedby="err-email ok-email" />
              {!errors.email && <span className="absolute top-1/2 right-3 -translate-y-1/2 text-ok-400 animate-pop" aria-hidden><Icon name="check" size={18} /></span>}
              {!errors.email && <span id="ok-email" className="sr-only">Correo válido</span>}
            </div>
          ),
            <InfoTip label="¿Para qué usamos tu correo?">Para enviarte la confirmación y tu código de acceso. No lo usamos para publicidad sin tu permiso.</InfoTip>)}
          {suggestion && <p className="-mt-2 text-xs text-warn-400">¿Quisiste decir <button type="button" className="font-semibold underline" onClick={() => setEmail(suggestion)}>{suggestion}</button>?</p>}
          </>
        )}
        {!account && (
          <label className="flex items-start gap-2.5 text-sm text-muted">
            <input type="checkbox" className="mt-0.5 h-4 w-4 accent-[var(--color-brand-500)]" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
            <span>Recordar mi nombre y correo en este dispositivo para la próxima compra. <span className="text-subtle">Nunca guardamos tu tarjeta.</span></span>
          </label>
        )}
      </fieldset>

      <fieldset disabled={locked} className="surface space-y-4 p-4 sm:p-5">
        <legend className="sr-only">Método de pago</legend>
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-base font-bold">Tarjeta de crédito o débito</h2>
          <span className="flex items-center gap-1 text-xs text-subtle"><Icon name="lock" size={14} /> Datos protegidos</span>
        </div>
        <CardPreview number={card} holder={holder} exp={exp} cvv={cvv} brand={brand} focus={focus} />
        {field('card', 'Número de tarjeta', (
          <div className="relative">
            <input id="f-card" className={cn('field pr-26 font-mono tracking-normal sm:tracking-wider', show('card') && 'border-bad-400', !errors.card && 'border-ok-500/70')} inputMode="numeric" autoComplete="cc-number" placeholder={brand === 'amex' ? '0000 000000 00000' : '0000 0000 0000 0000'} value={card}
              maxLength={cardNeed + (brand === 'amex' ? 2 : 3)}
              onChange={(e) => setCard(formatCardNumber(e.target.value))} onFocus={onFocus('card')} onBlur={blur('card')} aria-invalid={!!show('card')} aria-describedby="err-card card-count" />
            {brand && brand !== 'desconocida' && <span key={brand} className="absolute top-1/2 right-3 -translate-y-1/2 rounded-md bg-ink-700 px-2 py-0.5 text-xs font-bold animate-pop">{BRAND_LABEL[brand]}</span>}
          </div>
        ))}
        <div className="-mt-2 flex items-center gap-2" id="card-count" aria-live="polite">
          <div className="h-1 flex-1 overflow-hidden rounded-full bg-ink-700" aria-hidden>
            <div className={cn('h-full rounded-full transition-all duration-300', !errors.card ? 'bg-ok-400' : cardDigits >= cardNeed ? 'bg-bad-400' : 'bg-brand-400')} style={{ width: `${Math.min(100, (cardDigits / cardNeed) * 100)}%` }} />
          </div>
          <p className={cn('text-xs tabular-nums', !errors.card ? 'font-semibold text-ok-400' : 'text-subtle')}>{!errors.card ? '✓ Número completo' : `${cardDigits} de ${cardNeed} dígitos`}</p>
        </div>
        {field('holder', 'Nombre en la tarjeta', <input id="f-holder" className="field uppercase" autoComplete="cc-name" value={holder} onChange={(e) => setHolder(e.target.value.replace(/[^A-Za-zÁÉÍÓÚÜÑáéíóúüñ' .-]/g, ''))} onFocus={() => { setFocus('holder'); if (!holder.trim() && `${first} ${last}`.trim().length > 2) setHolder(`${first.trim()} ${last.trim()}`.toUpperCase()); }} onBlur={blur('holder')} aria-invalid={!!show('holder')} aria-describedby="err-holder" />)}
        <div className="grid grid-cols-2 gap-4">
          {field('exp', 'Vencimiento', <input id="f-exp" className="field font-mono" inputMode="numeric" autoComplete="cc-exp" placeholder="MM/AA" value={exp} onChange={(e) => setExp(formatExpiry(e.target.value))} onFocus={onFocus('exp')} onBlur={blur('exp')} aria-invalid={!!show('exp')} aria-describedby="err-exp" />)}
          {field('cvv', 'Código de seguridad', <input id="f-cvv" className="field font-mono" inputMode="numeric" autoComplete="cc-csc" placeholder={brand === 'amex' ? '0000' : '000'} maxLength={brand === 'amex' ? 4 : 3} value={cvv} onChange={(e) => setCvv(digitsOnly(e.target.value).slice(0, brand === 'amex' ? 4 : 3))} onFocus={onFocus('cvv')} onBlur={blur('cvv')} aria-invalid={!!show('cvv')} aria-describedby="err-cvv" />,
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
      {submitted && firstError && <Notice key={attempt} tone="warn" className="[animation:shake_0.4s_ease-in-out]">Revisa los campos marcados en rojo para continuar.</Notice>}

      <div className="surface flex items-center justify-between gap-3 p-4">
        <div>
          <p className="text-sm text-muted">Total definitivo</p>
          <p className="text-2xl font-extrabold tabular-nums">{money(totals.total)}</p>
          {totals.discounts.length > 0 && <p className="text-xs text-ok-400">Incluye {totals.discounts.map((d) => `${d.label} (−${money(d.amount)})`).join(', ')}</p>}
        </div>
        <div className="hidden lg:block"><Button size="lg" loading={processing} disabled={promoInvalid || status === 'success'} onClick={pay} icon="lock">{status === 'success' ? 'Pago aprobado' : processing ? 'Procesando…' : `Pagar ${money(totals.total)}`}</Button></div>
      </div>
      <p className="text-xs text-subtle">Al pagar aceptas los términos de compra. Los boletos no son reembolsables salvo cancelación de la función. Tarjetas de prueba disponibles: {TEST_CARDS.map((t) => t.number).join(' · ')}.</p>

      <LoginDialog open={loginOpen} onClose={() => setLoginOpen(false)} reason={`Inicia sesión para llenar tus datos y sumar ${pointsFor(totals.total)} puntos con esta compra. Si prefieres, cierra y sigue como invitado.`} />
      {processing && <PaymentOverlay phase="processing" step={procStep} amount={totals.total} card="" redirectMs={0} />}
      {status === 'success' && approved && <PaymentOverlay phase="success" step={3} amount={approved.amount} card={approved.card} authorization={approved.authorization} redirectMs={approved.redirectMs} />}
    </div>
  );
}
