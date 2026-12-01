import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export interface FlowActionMeta {
  label: string;
  disabled?: boolean;
  loading?: boolean;
  /** Qué falta para continuar (se muestra junto al botón). */
  hint?: string | null;
  secondaryLabel?: string;
}

interface Ctx {
  meta: FlowActionMeta | null;
  setMeta: (m: FlowActionMeta | null) => void;
  handler: React.MutableRefObject<(() => void) | null>;
  secondary: React.MutableRefObject<(() => void) | null>;
}

const FlowCtx = createContext<Ctx | null>(null);

export function FlowActionProvider({ children }: { children: ReactNode }) {
  const [meta, setMeta] = useState<FlowActionMeta | null>(null);
  const handler = useRef<(() => void) | null>(null);
  const secondary = useRef<(() => void) | null>(null);
  return <FlowCtx.Provider value={{ meta, setMeta, handler, secondary }}>{children}</FlowCtx.Provider>;
}

export function useFlowActionState() {
  const c = useContext(FlowCtx);
  if (!c) throw new Error('FlowActionProvider requerido');
  return c;
}

/** Cada paso declara su acción principal; el layout la muestra en el carrito y en la barra móvil. */
export function useFlowAction(a: FlowActionMeta & { onClick: () => void; onSecondary?: () => void }) {
  const { setMeta, handler, secondary } = useFlowActionState();
  handler.current = a.onClick;
  secondary.current = a.onSecondary ?? null;
  useEffect(() => {
    setMeta({ label: a.label, disabled: a.disabled, loading: a.loading, hint: a.hint, secondaryLabel: a.secondaryLabel });
  }, [a.label, a.disabled, a.loading, a.hint, a.secondaryLabel, setMeta]);
  useEffect(() => () => setMeta(null), [setMeta]);
}
