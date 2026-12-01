import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { Showtime } from '../domain/types';
import { EMPTY_TICKETS, totalTickets, type TicketCounts } from '../domain/pricing';

/**
 * Carrito persistente. Invariantes:
 *  - nunca hay más asientos que boletos;
 *  - cambiar de función conserva boletos y alimentos, y libera asientos (otra sala);
 *  - cambiar de película conserva boletos y alimentos.
 */
export interface CheckoutState {
  movieId: string | null;
  showtime: Showtime | null;
  tickets: TicketCounts;
  seats: string[];
  hold: { expiresAt: number; seats: string[] } | null;
  food: Record<string, number>;
  foodDone: boolean;
  ticketPromo: { id: string; codes: string[] } | null;
  foodPromoId: string | null;
  /** Aviso que debe verse en el siguiente paso (p. ej. asientos liberados). */
  notice: string | null;

  setMovie: (id: string) => void;
  setShowtime: (s: Showtime) => void;
  setTickets: (t: TicketCounts) => void;
  toggleSeat: (id: string) => void;
  setSeats: (ids: string[]) => void;
  removeSeat: (id: string) => void;
  setHold: (h: CheckoutState['hold']) => void;
  setFoodQty: (key: string, qty: number) => void;
  setFoodDone: (v: boolean) => void;
  applyTicketPromo: (id: string, codes?: string[]) => void;
  removeTicketPromo: () => void;
  setFoodPromo: (id: string | null) => void;
  setNotice: (n: string | null) => void;
  reset: () => void;
}

const initial = {
  movieId: null,
  showtime: null,
  tickets: EMPTY_TICKETS,
  seats: [] as string[],
  hold: null,
  food: {} as Record<string, number>,
  foodDone: false,
  ticketPromo: null,
  foodPromoId: null,
  notice: null,
};

export const useCheckout = create<CheckoutState>()(
  persist(
    (set) => ({
      ...initial,
      setMovie: (id) =>
        set((s) => (s.movieId === id ? s : { movieId: id, showtime: null, seats: [], hold: null, notice: null })),
      setShowtime: (showtime) =>
        set((s) => {
          if (s.showtime?.id === showtime.id) return { showtime };
          const hadSeats = s.seats.length > 0;
          return {
            movieId: showtime.movieId,
            showtime,
            seats: [],
            hold: null,
            notice: hadSeats ? 'Cambiaste de función: conservamos tus boletos y alimentos, pero debes elegir asientos en la nueva sala.' : null,
          };
        }),
      setTickets: (tickets) =>
        set((s) => {
          const total = totalTickets(tickets);
          if (s.seats.length <= total) return { tickets };
          const kept = s.seats.slice(0, total);
          const dropped = s.seats.slice(total);
          return {
            tickets,
            seats: kept,
            notice: `Liberamos ${dropped.length === 1 ? 'el asiento' : 'los asientos'} ${dropped.join(', ')} porque ahora tienes ${total} ${total === 1 ? 'boleto' : 'boletos'}.`,
          };
        }),
      toggleSeat: (id) =>
        set((s) => {
          if (s.seats.includes(id)) return { seats: s.seats.filter((x) => x !== id) };
          const total = totalTickets(s.tickets);
          if (s.seats.length >= total) {
            // Con un solo boleto, tocar otro asiento lo reemplaza (comportamiento esperado).
            if (total === 1) return { seats: [id] };
            return s;
          }
          return { seats: [...s.seats, id] };
        }),
      setSeats: (seats) => set({ seats }),
      removeSeat: (id) => set((s) => ({ seats: s.seats.filter((x) => x !== id) })),
      setHold: (hold) => set({ hold }),
      setFoodQty: (key, qty) =>
        set((s) => {
          const food = { ...s.food };
          if (qty <= 0) delete food[key];
          else food[key] = Math.min(qty, 20);
          return { food };
        }),
      setFoodDone: (foodDone) => set({ foodDone }),
      applyTicketPromo: (id, codes = []) => set({ ticketPromo: { id, codes } }),
      removeTicketPromo: () => set({ ticketPromo: null }),
      setFoodPromo: (foodPromoId) => set({ foodPromoId }),
      setNotice: (notice) => set({ notice }),
      reset: () => set({ ...initial }),
    }),
    { name: 'cx-checkout', version: 1 },
  ),
);

export function hasActiveCart(s: Pick<CheckoutState, 'showtime' | 'tickets'>): boolean {
  return !!s.showtime;
}
