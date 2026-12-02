import { create } from 'zustand';
import { persist } from 'zustand/middleware';

/**
 * Datos de contacto del invitado, sólo si eligió «Recordar mis datos en este dispositivo».
 * Nunca se guardan datos de tarjeta.
 */
interface BuyerState {
  saved: { first: string; last: string; email: string } | null;
  remember: (data: { first: string; last: string; email: string }) => void;
  forget: () => void;
}

export const useBuyer = create<BuyerState>()(
  persist(
    (set) => ({
      saved: null,
      remember: (saved) => set({ saved }),
      forget: () => set({ saved: null }),
    }),
    { name: 'cx-buyer' },
  ),
);
