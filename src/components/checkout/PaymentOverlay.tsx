import { createPortal } from 'react-dom';
import { cn, money } from '../../lib/format';

const STEPS = ['Verificando los datos de tu tarjeta', 'Autorizando con el banco (prueba)', 'Apartando tus asientos'];
const BURST = Array.from({ length: 14 }, (_, i) => ({ a: `${(360 / 14) * i}deg`, c: ['#34d399', '#60a5fa', '#fbbf24', '#f472b6'][i % 4], d: `${(i % 3) * 40}ms` }));

function Spinner() {
  return (
    <svg className="animate-spin" width="16" height="16" viewBox="0 0 24 24" aria-hidden>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

/**
 * Pantalla de procesamiento del pago de prueba y animación de «Pago aprobado».
 * En «reducir movimiento» las animaciones se vuelven instantáneas (regla global en styles.css).
 */
export function PaymentOverlay({ phase, step, amount, card, authorization, redirectMs }: {
  phase: 'processing' | 'success';
  step: number;
  amount: number;
  card: string;
  authorization?: string;
  redirectMs: number;
}) {
  const done = phase === 'success';
  // Se monta en <body> para quedar por encima del encabezado y de la barra inferior del flujo.
  return createPortal(
    <div className="fixed inset-0 z-[100] grid place-items-center bg-ink-950/85 backdrop-blur-sm animate-fade-in" role="alertdialog" aria-modal="true" aria-labelledby="pay-t" aria-describedby="pay-d">
      <div className="surface mx-4 w-full max-w-sm overflow-hidden p-6 text-center animate-fade-up">
        <div className="relative mx-auto grid h-24 w-24 place-items-center">
          {done ? (
            <>
              <span className="absolute inset-0 rounded-full bg-ok-500/30 [animation:success-ring_0.9s_ease-out_0.1s_both]" />
              <span className="absolute inset-0 rounded-full bg-ok-500/20 [animation:success-ring_0.9s_ease-out_0.35s_both]" />
              {BURST.map((p) => (
                <span key={p.a} className="absolute top-1/2 left-1/2 -mt-1 -ml-1 h-2 w-2 rounded-full [animation:burst_0.8s_cubic-bezier(0.2,0.8,0.3,1)_both]" style={{ ['--a' as string]: p.a, background: p.c, animationDelay: `calc(0.25s + ${p.d})` }} />
              ))}
              <span className="relative grid h-24 w-24 place-items-center rounded-full bg-ok-500 shadow-[0_0_40px_-6px_var(--color-ok-500)] [animation:success-pop_0.5s_cubic-bezier(0.2,0.9,0.3,1.2)_both]">
                <svg width="46" height="46" viewBox="0 0 24 24" aria-hidden>
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="white" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round" pathLength={48} strokeDasharray="48" className="animate-check" />
                </svg>
              </span>
            </>
          ) : (
            <span className="grid h-20 w-20 place-items-center rounded-full bg-brand-500/15 text-brand-300">
              <svg className="animate-spin" width="36" height="36" viewBox="0 0 24 24" aria-hidden><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" /><path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
            </span>
          )}
        </div>

        <div role="status" aria-live="assertive">
          <p id="pay-t" className={cn('mt-5 text-xl font-extrabold', done && 'text-ok-400')}>{done ? '¡Pago aprobado!' : 'Procesando tu pago de prueba…'}</p>
          <p id="pay-d" className="mt-1 text-sm text-muted">
            {done ? <>Se cobraron <strong className="text-fg tabular-nums">{money(amount)}</strong> a tu {card} (simulado).</> : 'No cierres ni recargues esta página. Sólo se procesará una vez.'}
          </p>
        </div>

        <ol className="mt-5 space-y-2 text-left text-sm">
          {STEPS.map((s, i) => {
            const ok = done || i < step;
            const active = !done && i === step;
            return (
              <li key={s} className={cn('flex items-center gap-2.5 transition-colors', ok ? 'text-fg' : active ? 'text-brand-300' : 'text-subtle')}>
                <span className={cn('grid h-6 w-6 shrink-0 place-items-center rounded-full border', ok ? 'border-ok-500 bg-ok-500/15 text-ok-400' : active ? 'border-brand-400 text-brand-300' : 'border-line')}>
                  {ok ? <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" /></svg> : active ? <Spinner /> : <span className="text-[11px]">{i + 1}</span>}
                </span>
                {s}
              </li>
            );
          })}
        </ol>

        {done && (
          <div className="mt-5 animate-fade-up">
            {authorization && <p className="text-xs text-subtle">Autorización <span className="font-mono text-muted">{authorization}</span></p>}
            <p className="mt-2 text-sm font-semibold text-brand-300">Preparando tus boletos…</p>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-700">
              <div className="h-full origin-left rounded-full bg-gradient-to-r from-brand-400 to-ok-400" style={{ animation: `fill-bar ${redirectMs}ms linear both` }} />
            </div>
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
