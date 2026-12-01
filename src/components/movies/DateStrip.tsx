import { useRef } from 'react';
import { chipDate, fromDayKey, relativeDayLabel, shortDate } from '../../lib/dates';
import { cn } from '../../lib/format';
import { IconButton } from '../ui/Button';

/** Fechas siempre en español y con un solo formato: "Hoy · 1 dic". */
export function DateStrip({ days, value, onChange, nowMs, counts, label = 'Elige una fecha' }: {
  days: string[];
  value: string;
  onChange: (d: string) => void;
  nowMs: number;
  counts?: Record<string, number>;
  label?: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const ref0 = new Date(nowMs);
  const scroll = (dir: number) => ref.current?.scrollBy({ left: dir * 240, behavior: 'smooth' });
  return (
    <div className="flex items-center gap-1">
      <div className="hidden sm:block"><IconButton icon="chevron-left" label="Fechas anteriores" onClick={() => scroll(-1)} /></div>
      <div ref={ref} role="radiogroup" aria-label={label} className="scrollbar-none -mx-1 flex flex-1 snap-x gap-2 overflow-x-auto px-1 py-1">
        {days.map((d) => {
          const date = fromDayKey(d);
          const active = d === value;
          const n = counts?.[d];
          const empty = n === 0;
          return (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={active}
              aria-label={`${chipDate(date, ref0)}${n !== undefined ? `, ${n === 0 ? 'sin funciones disponibles' : `${n} ${n === 1 ? 'función disponible' : 'funciones disponibles'}`}` : ''}`}
              onClick={() => onChange(d)}
              className={cn(
                'flex min-w-[4.6rem] shrink-0 snap-start flex-col items-center rounded-2xl border px-3 py-2 transition-all',
                active ? 'border-brand-500 bg-brand-500 text-white shadow-[0_8px_24px_-12px_var(--color-brand-500)]' : 'border-line bg-ink-900 text-fg hover:border-brand-400/70',
                empty && !active && 'opacity-60',
              )}
            >
              <span className={cn('text-xs font-semibold', active ? 'text-white/85' : 'text-muted')}>{relativeDayLabel(date, ref0)}</span>
              <span className="text-[0.95rem] font-bold">{shortDate(date)}</span>
              {n !== undefined && <span className={cn('text-[0.65rem]', active ? 'text-white/80' : empty ? 'text-subtle' : 'text-ok-400')}>{empty ? 'Sin funciones' : `${n} func.`}</span>}
            </button>
          );
        })}
      </div>
      <div className="hidden sm:block"><IconButton icon="chevron-right" label="Fechas siguientes" onClick={() => scroll(1)} /></div>
    </div>
  );
}
