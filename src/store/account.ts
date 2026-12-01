import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Account } from '../domain/types';
import { now } from '../lib/clock';

/**
 * Cuenta de DEMOSTRACIÓN. No se conecta con Club Cinépolis real ni envía datos;
 * sólo vive en este navegador.
 */
interface AccountState {
  account: Account | null;
  signIn: (email: string, name?: string) => void;
  register: (data: { name: string; email: string; birthMonth: number }) => void;
  signOut: () => void;
  addPoints: (n: number) => void;
}

export const useAccount = create<AccountState>()(
  persist(
    (set) => ({
      account: null,
      signIn: (email, name) =>
        set({
          account: {
            email,
            name: name ?? email.split('@')[0].replace(/[._-]+/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
            points: 320,
            level: 'Fan',
            // Para que la demo de "Cumpleaños 2x1" sea verificable, se asume el mes actual.
            birthMonth: now().getMonth() + 1,
          },
        }),
      register: ({ name, email, birthMonth }) => set({ account: { name, email, birthMonth, points: 0, level: 'Club' } }),
      signOut: () => set({ account: null }),
      addPoints: (n) => set((s) => (s.account ? { account: { ...s.account, points: s.account.points + n } } : s)),
    }),
    { name: 'cx-account' },
  ),
);
