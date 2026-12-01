import type { Showtime } from './types';

/** Minutos antes del inicio en que se advierte "empieza pronto". */
export const STARTING_SOON_MIN = 20;

export type ShowtimeAvailability =
  | { ok: true; startingSoon: boolean; lowSeats: boolean; msUntilStart: number }
  | { ok: false; code: 'started' | 'soldout' | 'cancelled'; title: string; message: string };

/**
 * Regla única de compra (Observación 1 del análisis): una función que ya comenzó,
 * agotada o cancelada NO se puede seleccionar. Se evalúa antes de entrar al flujo
 * y se vuelve a evaluar en cada paso.
 */
export function showtimeAvailability(s: Showtime, nowMs: number): ShowtimeAvailability {
  const start = new Date(s.startsAt).getTime();
  if (s.status === 'cancelled') {
    return { ok: false, code: 'cancelled', title: 'Función cancelada', message: s.statusReason ?? 'Esta función se canceló.' };
  }
  if (start <= nowMs) {
    return { ok: false, code: 'started', title: 'La función ya comenzó', message: 'La venta en línea cierra a la hora de inicio de la función.' };
  }
  if (s.status === 'soldout' || s.seatsAvailable <= 0) {
    return { ok: false, code: 'soldout', title: 'Función agotada', message: 'Ya no quedan asientos disponibles para esta función.' };
  }
  const msUntilStart = start - nowMs;
  return {
    ok: true,
    msUntilStart,
    startingSoon: msUntilStart <= STARTING_SOON_MIN * 60_000,
    lowSeats: s.seatsAvailable <= Math.max(8, Math.round(s.seatsTotal * 0.1)),
  };
}

export function isPurchasable(s: Showtime, nowMs: number): boolean {
  return showtimeAvailability(s, nowMs).ok;
}

/**
 * Alternativas cuando una función deja de estar disponible: primero otras funciones
 * de la misma película el mismo día y en el mismo cine; luego en otros cines.
 */
export function suggestAlternatives(failed: Showtime, all: Showtime[], nowMs: number, limit = 4): Showtime[] {
  const sameDay = (s: Showtime) => new Date(s.startsAt).toDateString() === new Date(failed.startsAt).toDateString();
  const candidates = all
    .filter((s) => s.id !== failed.id && s.movieId === failed.movieId && isPurchasable(s, nowMs))
    .sort((a, b) => {
      const score = (s: Showtime) =>
        (s.cinemaId === failed.cinemaId ? 0 : 2) + (sameDay(s) ? 0 : 1);
      return score(a) - score(b) || new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
    });
  return candidates.slice(0, limit);
}
