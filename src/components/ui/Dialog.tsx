import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/format';
import { IconButton } from './Button';

/**
 * Diálogo accesible sobre <dialog> nativo (trampa de foco, Esc, inert del fondo).
 * En móvil se presenta como hoja inferior con altura máxima y pie fijo,
 * para que el botón principal siempre sea visible (Obs. 2 del análisis).
 */
export function Dialog({
  open, onClose, title, description, children, footer, size = 'md', dismissible = true, labelledBy,
}: {
  open: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  footer?: ReactNode;
  size?: 'sm' | 'md' | 'lg';
  dismissible?: boolean;
  labelledBy?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      d.showModal();
      document.documentElement.style.overflow = 'hidden';
    } else if (!open && d.open) {
      d.close();
    }
    return () => { if (!open) document.documentElement.style.overflow = ''; };
  }, [open]);

  useEffect(() => () => { document.documentElement.style.overflow = ''; }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={labelledBy ?? (title ? titleId : undefined)}
      aria-describedby={description ? descId : undefined}
      onCancel={(e) => { e.preventDefault(); if (dismissible) onClose(); }}
      onClick={(e) => { if (dismissible && e.target === ref.current) onClose(); }}
      className={cn(
        'm-0 mt-auto w-full max-w-none max-h-[calc(100dvh-var(--sat)-1rem)] overflow-hidden rounded-t-3xl border border-line bg-ink-900 p-0 shadow-[var(--shadow-pop)] backdrop:animate-fade-in',
        'sm:m-auto sm:max-h-[86dvh] sm:rounded-3xl',
        size === 'sm' && 'sm:max-w-md',
        size === 'md' && 'sm:max-w-lg',
        size === 'lg' && 'sm:max-w-2xl',
        open && 'animate-fade-up',
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-var(--sat)-1rem)] flex-col sm:max-h-[86dvh]">
          {(title || dismissible) && (
            <div className="flex items-start gap-3 px-5 pt-5 pb-3 sm:px-6">
              <div className="min-w-0 flex-1">
                {title && <h2 id={titleId} className="text-lg font-bold leading-tight text-balance sm:text-xl">{title}</h2>}
                {description && <p id={descId} className="mt-1.5 text-sm text-muted">{description}</p>}
              </div>
              {dismissible && <IconButton icon="x" label="Cerrar" onClick={onClose} className="-mt-1 -mr-2" />}
            </div>
          )}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5 sm:px-6">{children}</div>
          {footer && <div className="border-t border-line bg-ink-900 px-5 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-6">{footer}</div>}
        </div>
      )}
    </dialog>
  );
}
