import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { cn } from '../../lib/format';
import { Icon, type IconName } from './Icon';
import { Button } from './Button';
import { haptic } from '../../lib/haptics';

export function Badge({ children, tone = 'neutral', className, title }: { children: ReactNode; tone?: 'neutral' | 'brand' | 'ok' | 'warn' | 'bad' | 'club' | 'gold'; className?: string; title?: string }) {
  const tones = {
    neutral: 'bg-ink-700/70 text-muted border-line-strong',
    brand: 'bg-brand-500/15 text-brand-300 border-brand-500/40',
    ok: 'bg-ok-500/12 text-ok-400 border-ok-500/40',
    warn: 'bg-warn-500/12 text-warn-400 border-warn-500/40',
    bad: 'bg-bad-500/12 text-bad-400 border-bad-500/40',
    club: 'bg-club-500/15 text-club-400 border-club-500/40',
    gold: 'bg-gold-400/15 text-gold-400 border-gold-400/40',
  } as const;
  return (
    <span title={title} className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[0.72rem] font-semibold leading-none tracking-wide', tones[tone], className)}>
      {children}
    </span>
  );
}

/** Control + / − con límites, sin valores negativos y con etiquetas accesibles. */
export function QuantityStepper({
  value, onChange, min = 0, max, label, disabledReason, size = 'md',
}: {
  value: number;
  onChange: (n: number) => void;
  min?: number;
  max: number;
  label: string;
  disabledReason?: string | null;
  size?: 'sm' | 'md';
}) {
  const dim = size === 'sm' ? 'h-9 w-9' : 'h-11 w-11';
  const atMax = value >= max;
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`Cantidad de ${label}`}>
      <button
        type="button"
        className={cn(dim, 'inline-flex items-center justify-center rounded-full border transition-colors',
          value > min ? 'border-brand-400 text-brand-300 hover:bg-brand-500/15' : 'border-line text-ink-600')}
        onClick={() => { haptic(6); onChange(Math.max(min, value - 1)); }}
        disabled={value <= min}
        aria-label={`Quitar un ${label}`}
      >
        <Icon name="minus" size={18} />
      </button>
      <output aria-live="polite" className={cn('min-w-8 text-center font-bold tabular-nums', size === 'sm' ? 'text-base' : 'text-lg')}>{value}</output>
      <button
        type="button"
        className={cn(dim, 'inline-flex items-center justify-center rounded-full transition-colors',
          !atMax && !disabledReason ? 'bg-brand-500 text-white hover:bg-brand-400' : 'bg-ink-700 text-subtle')}
        onClick={() => { haptic(8); onChange(Math.min(max, value + 1)); }}
        disabled={atMax || !!disabledReason}
        aria-label={`Agregar un ${label}`}
      >
        <Icon name="plus" size={18} />
      </button>
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('skeleton', className)} aria-hidden="true" />;
}

/** Error con causa y siguiente acción (heurística 9). */
export function ErrorState({ title = 'Algo salió mal', message, onRetry, children }: { title?: string; message?: string; onRetry?: () => void; children?: ReactNode }) {
  return (
    <div role="alert" className="surface flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-bad-500/15 text-bad-400"><Icon name="warning" size={24} /></span>
      <h3 className="text-lg font-bold">{title}</h3>
      {message && <p className="max-w-md text-sm text-muted">{message} Revisa tu conexión a internet e inténtalo de nuevo; tu selección se conserva.</p>}
      <div className="flex flex-wrap justify-center gap-2">
        {onRetry && <Button icon="refresh" onClick={onRetry}>Reintentar</Button>}
        {children}
      </div>
    </div>
  );
}

export function EmptyState({ icon = 'film', title, message, children }: { icon?: IconName; title: string; message?: ReactNode; children?: ReactNode }) {
  return (
    <div className="surface flex flex-col items-center gap-3 px-6 py-10 text-center">
      <span className="grid h-12 w-12 place-items-center rounded-full bg-brand-500/15 text-brand-300"><Icon name={icon} size={24} /></span>
      <h3 className="text-lg font-bold text-balance">{title}</h3>
      {message && <div className="max-w-md text-sm text-muted">{message}</div>}
      {children && <div className="mt-1 flex flex-wrap justify-center gap-2">{children}</div>}
    </div>
  );
}

/** Ayuda contextual breve (heurística 10). Se abre con clic/tap y se cierra con Esc o al salir. */
export function InfoTip({ label, children, className, align = 'left' }: { label: string; children: ReactNode; className?: string; align?: 'left' | 'right' }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDoc); document.removeEventListener('keydown', onKey); };
  }, [open]);
  return (
    <span ref={ref} className={cn('relative inline-flex align-middle', className)}>
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={(e) => { e.stopPropagation(); setOpen((o) => !o); }}
        className="inline-flex h-6 w-6 items-center justify-center rounded-full text-subtle hover:bg-ink-700 hover:text-brand-300"
      >
        <Icon name="help" size={16} />
      </button>
      {open && (
        <span
          id={id}
          role="tooltip"
          className={cn('absolute top-7 z-40 w-64 max-w-[80vw] animate-fade-in rounded-xl border border-line-strong bg-ink-800 p-3 text-left text-[0.82rem] font-normal leading-snug text-fg shadow-[var(--shadow-pop)]',
            align === 'left' ? 'left-0' : 'right-0')}
        >
          {children}
        </span>
      )}
    </span>
  );
}

/** Pestañas segmentadas (role=tablist). */
export function Segmented<T extends string>({ value, onChange, options, label, className }: {
  value: T; onChange: (v: T) => void; options: { value: T; label: string; count?: number }[]; label: string; className?: string;
}) {
  return (
    <div role="tablist" aria-label={label} className={cn('grid w-full auto-cols-fr grid-flow-col rounded-2xl border border-line bg-ink-900 p-1 sm:inline-grid sm:w-auto sm:auto-cols-auto', className)}>
      {options.map((o) => {
        const active = o.value === value;
        return (
          <button
            key={o.value}
            role="tab"
            type="button"
            aria-selected={active}
            onClick={() => onChange(o.value)}
            className={cn('min-w-0 rounded-xl px-2 py-2 text-center text-[0.8rem] leading-tight font-semibold transition-colors sm:px-4 sm:text-sm',
              active ? 'bg-brand-500 text-white shadow' : 'text-muted hover:text-white')}
          >
            {o.label}
            {o.count !== undefined && <span className={cn('ml-1 text-xs', active ? 'text-white/80' : 'text-subtle')}>{o.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export function Notice({ tone = 'info', title, children, icon, action, className }: {
  tone?: 'info' | 'warn' | 'bad' | 'ok'; title?: ReactNode; children?: ReactNode; icon?: IconName; action?: ReactNode; className?: string;
}) {
  const tones = {
    info: 'border-brand-500/40 bg-brand-500/10 text-brand-300',
    warn: 'border-warn-500/40 bg-warn-500/10 text-warn-400',
    bad: 'border-bad-500/40 bg-bad-500/10 text-bad-400',
    ok: 'border-ok-500/40 bg-ok-500/10 text-ok-400',
  } as const;
  const defaultIcon: Record<typeof tone, IconName> = { info: 'info', warn: 'warning', bad: 'alert', ok: 'check-circle' };
  return (
    <div role={tone === 'bad' || tone === 'warn' ? 'alert' : 'status'} className={cn('flex gap-3 rounded-2xl border p-3.5 animate-fade-in', tones[tone], className)}>
      <Icon name={icon ?? defaultIcon[tone]} size={20} className="mt-0.5 shrink-0" />
      <div className="min-w-0 flex-1 text-sm">
        {title && <p className="font-semibold text-fg">{title}</p>}
        {children && <div className="text-muted [&_strong]:text-fg">{children}</div>}
        {action && <div className="mt-2.5 flex flex-wrap gap-2">{action}</div>}
      </div>
    </div>
  );
}
