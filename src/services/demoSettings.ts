import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Herramientas de demostración / QA. Permiten reproducir los casos de error que
 * pide el plan de pruebas (conexión, carga lenta, asiento tomado, pago rechazado).
 */
export interface DemoSettings {
  latency: 'rapida' | 'normal' | 'lenta';
  failNextRequest: boolean;
  seatConflictOnHold: boolean;
  forcePaymentDecline: boolean;
  set: (patch: Partial<Omit<DemoSettings, 'set'>>) => void;
}

export const useDemoSettings = create<DemoSettings>()(
  persist(
    (set) => ({
      latency: 'normal',
      failNextRequest: false,
      seatConflictOnHold: false,
      forcePaymentDecline: false,
      set: (patch) => set(patch),
    }),
    { name: 'cx-demo-settings' },
  ),
);
