/**
 * Capa de acceso a datos. Hoy responde con datos de DEMOSTRACIÓN generados
 * localmente; para integrar la API oficial basta con reimplementar estas
 * funciones manteniendo las firmas.
 */
import type { Cinema, Movie, SeatMap, Showtime } from '../domain/types';
import { CINEMAS } from '../data/cinemas';
import { getMovies } from '../data/movies';
import { findShowtime, showtimesFor } from './showtimes';
import { buildSeatMap } from './seats';
import { useDemoSettings } from './demoSettings';
import { nowMs } from '../lib/clock';
import { showtimeAvailability } from '../domain/availability';

export class ApiError extends Error {
  constructor(public code: 'network' | 'not_found' | 'unavailable' | 'conflict' | 'declined' | 'invalid', message: string) {
    super(message);
  }
}

const LATENCY = { rapida: 60, normal: 320, lenta: 2400 } as const;

async function simulate<T>(fn: () => T): Promise<T> {
  const settings = useDemoSettings.getState();
  await new Promise((r) => setTimeout(r, LATENCY[settings.latency] * (0.7 + Math.random() * 0.6)));
  if (settings.failNextRequest) {
    settings.set({ failNextRequest: false });
    throw new ApiError('network', 'No pudimos conectarnos con el servidor.');
  }
  return fn();
}

// --- Asientos vendidos / apartados en esta sesión de demostración ---
const SOLD_KEY = 'cx-sold-seats';
function readSold(): Record<string, string[]> {
  try { return JSON.parse(localStorage.getItem(SOLD_KEY) ?? '{}'); } catch { return {}; }
}
function writeSold(v: Record<string, string[]>) {
  try { localStorage.setItem(SOLD_KEY, JSON.stringify(v)); } catch { /* almacenamiento no disponible */ }
}
/** Asientos que "otra persona" tomó durante la demostración. */
const takenByOthers = new Map<string, Set<string>>();

function occupiedExtra(showtimeId: string): string[] {
  return [...(readSold()[showtimeId] ?? []), ...(takenByOthers.get(showtimeId) ?? [])];
}

export const api = {
  listMovies: (): Promise<Movie[]> => simulate(() => getMovies()),

  listCinemas: (): Promise<Cinema[]> => simulate(() => CINEMAS),

  listShowtimes: (opts: { cinemaId?: string | null; movieId?: string; day?: string }): Promise<Showtime[]> =>
    simulate(() => showtimesFor(opts)),

  getShowtime: (id: string): Promise<Showtime> =>
    simulate(() => {
      const s = findShowtime(id);
      if (!s) throw new ApiError('not_found', 'No encontramos esta función.');
      return s;
    }),

  getSeatMap: (showtimeId: string): Promise<SeatMap> =>
    simulate(() => {
      const s = findShowtime(showtimeId);
      if (!s) throw new ApiError('not_found', 'No encontramos esta función.');
      return buildSeatMap(s, occupiedExtra(showtimeId));
    }),

  /**
   * Aparta asientos. Revalida la función y cada asiento.
   * Devuelve los asientos que ya no están disponibles para que la UI los explique.
   */
  holdSeats: (showtimeId: string, seatIds: string[]): Promise<{ ok: true; expiresAt: number } | { ok: false; taken: string[] }> =>
    simulate(() => {
      const s = findShowtime(showtimeId);
      if (!s) throw new ApiError('not_found', 'No encontramos esta función.');
      const av = showtimeAvailability(s, nowMs());
      if (!av.ok) throw new ApiError('unavailable', av.title);
      const settings = useDemoSettings.getState();
      if (settings.seatConflictOnHold && seatIds.length > 0) {
        settings.set({ seatConflictOnHold: false });
        const victim = seatIds[seatIds.length - 1];
        const set = takenByOthers.get(showtimeId) ?? new Set();
        set.add(victim);
        takenByOthers.set(showtimeId, set);
      }
      const map = buildSeatMap(s, occupiedExtra(showtimeId));
      const taken = seatIds.filter((id) => map.seats.find((x) => x.id === id)?.state !== 'available');
      if (taken.length) return { ok: false as const, taken };
      return { ok: true as const, expiresAt: nowMs() + HOLD_MINUTES * 60_000 };
    }),

  /** Marca los asientos como vendidos tras un pago de prueba aprobado. */
  commitSeats: (showtimeId: string, seatIds: string[]) => {
    const sold = readSold();
    sold[showtimeId] = Array.from(new Set([...(sold[showtimeId] ?? []), ...seatIds]));
    writeSold(sold);
  },
};

export const HOLD_MINUTES = 10;
