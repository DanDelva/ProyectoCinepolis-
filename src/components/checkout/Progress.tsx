import { useNavigate } from 'react-router-dom';
import { STEPS, stepIndex, type StepId } from './flow';
import { cn } from '../../lib/format';
import { Icon } from '../ui/Icon';

/** Indicador de progreso: qué paso es, cuáles están listos y a cuáles se puede volver. */
export function Progress({ current, reachable }: { current: StepId; reachable: StepId }) {
  const nav = useNavigate();
  const ci = stepIndex(current);
  const ri = stepIndex(reachable);
  return (
    <>
      <nav aria-label="Progreso de la compra" className="hidden xl:block">
        <ol className="flex items-center gap-1">
          {STEPS.map((s, i) => {
            const done = i < ci || (i < ri && i !== ci);
            const active = i === ci;
            const canGo = i <= Math.max(ri, ci) && !active;
            return (
              <li key={s.id} className="flex flex-1 items-center gap-1 last:flex-none">
                <button
                  type="button"
                  disabled={!canGo}
                  onClick={() => nav(`/comprar/${s.id}`)}
                  aria-current={active ? 'step' : undefined}
                  className={cn('group flex items-center gap-2 rounded-full py-1 pr-2 text-sm font-semibold transition-colors',
                    active ? 'text-white' : done ? 'text-muted hover:text-white' : 'text-subtle')}
                >
                  <span className={cn('grid h-7 w-7 shrink-0 place-items-center rounded-full border text-xs transition-colors',
                    active ? 'border-brand-500 bg-brand-500 text-white' : done ? 'border-ok-500/60 bg-ok-500/15 text-ok-400' : 'border-line-strong')}>
                    {done && !active ? <Icon name="check" size={14} /> : i + 1}
                  </span>
                  <span className="whitespace-nowrap">{s.label}</span>
                  <span className="sr-only">{done ? '(completado)' : active ? '(paso actual)' : '(pendiente)'}</span>
                </button>
                {i < STEPS.length - 1 && <span className={cn('h-px flex-1', i < ci ? 'bg-ok-500/50' : 'bg-line')} aria-hidden="true" />}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="xl:hidden" aria-label="Progreso de la compra">
        <p className="text-xs font-semibold text-muted">Paso {ci + 1} de {STEPS.length} · <span className="text-white">{STEPS[ci].label}</span>{ci + 1 < STEPS.length && <span className="text-subtle"> · Sigue: {STEPS[ci + 1].label}</span>}</p>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-ink-800" role="progressbar" aria-valuemin={1} aria-valuemax={STEPS.length} aria-valuenow={ci + 1} aria-label={`Paso ${ci + 1} de ${STEPS.length}`}>
          <div className="h-full rounded-full bg-brand-500 transition-[width] duration-500" style={{ width: `${((ci + 1) / STEPS.length) * 100}%` }} />
        </div>
      </div>
    </>
  );
}
