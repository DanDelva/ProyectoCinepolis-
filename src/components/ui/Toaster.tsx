import { useToasts } from '../../store/toasts';
import { cn } from '../../lib/format';
import { Icon } from './Icon';

export function Toaster() {
  const { toasts, dismiss } = useToasts();
  return (
    <div aria-live="polite" aria-atomic="false" className="no-print pointer-events-none fixed inset-x-0 top-[calc(0.75rem+var(--sat))] z-[100] flex flex-col items-center gap-2 px-3 lg:top-auto lg:right-auto lg:bottom-6 lg:left-5 lg:items-start lg:flex-col-reverse">
      {toasts.map((t) => (
        <div
          key={t.id}
          role={t.tone === 'error' ? 'alert' : 'status'}
          className={cn(
            'pointer-events-auto flex w-full max-w-sm animate-fade-up items-start gap-3 rounded-2xl border bg-ink-800/95 p-3.5 shadow-[var(--shadow-pop)] backdrop-blur',
            t.tone === 'success' && 'border-ok-500/50',
            t.tone === 'info' && 'border-brand-500/50',
            t.tone === 'warning' && 'border-warn-500/50',
            t.tone === 'error' && 'border-bad-500/50',
          )}
        >
          <Icon
            name={t.tone === 'success' ? 'check-circle' : t.tone === 'error' ? 'alert' : t.tone === 'warning' ? 'warning' : 'info'}
            className={cn('mt-0.5 shrink-0', t.tone === 'success' && 'text-ok-400', t.tone === 'info' && 'text-brand-300', t.tone === 'warning' && 'text-warn-400', t.tone === 'error' && 'text-bad-400')}
          />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{t.title}</p>
            {t.body && <p className="mt-0.5 text-[0.82rem] text-muted">{t.body}</p>}
            {t.action && (
              <button type="button" className="mt-1.5 text-sm font-semibold text-brand-300 hover:underline" onClick={() => { t.action!.onClick(); dismiss(t.id); }}>
                {t.action.label}
              </button>
            )}
          </div>
          <button type="button" aria-label="Cerrar aviso" className="text-subtle hover:text-white" onClick={() => dismiss(t.id)}>
            <Icon name="x" size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
