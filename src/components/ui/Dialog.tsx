import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cn } from '../../lib/format';
import { IconButton } from './Button';

/**
 * Diálogo accesible sobre <dialog> nativo (trampa de foco, Esc, inert del fondo).
 * En móvil se presenta como hoja inferior con altura máxima y pie fijo,
 * para que el botón principal siempre sea visible (Obs. 2 del análisis).
 */
/** Bloqueo de desplazamiento con contador: si hay dos diálogos abiertos, sólo se libera al cerrar el último. */
let locks = 0;
function lockScroll() {
  if (locks++ === 0) document.documentElement.style.overflow = 'hidden';
}
function unlockScroll() {
  locks = Math.max(0, locks - 1);
  if (locks === 0) document.documentElement.style.overflow = '';
}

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

  // Abre el diálogo y bloquea el desplazamiento de la página; al cerrarse (o desmontarse)
  // siempre lo libera. Antes el bloqueo se quedaba puesto y la página dejaba de bajar.
  useEffect(() => {
    const d = ref.current;
    if (!d || !open) return;
    if (!d.open) d.showModal();
    lockScroll();
    return () => {
      unlockScroll();
      if (d.open) d.close();
    };
  }, [open]);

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
