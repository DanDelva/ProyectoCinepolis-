import type { Cinema, Format, Language, Movie, RoomType, Showtime } from '../domain/types';
import { CINEMAS, getCinema } from '../data/cinemas';
import { getMovies } from '../data/movies';
import { addDays, dayKey, fromDayKey, pad } from '../lib/dates';
import { now } from '../lib/clock';
import { pick, rng } from '../lib/random';
import { layoutFor } from './seats';

/** Días visibles en el selector de fecha (hoy + 6). */
export const DAYS_AHEAD = 7;

const SLOTS = [
  '11:00', '11:40', '12:20', '13:00', '13:45', '14:30', '15:10', '15:50', '16:30', '17:15',
  '18:00', '18:40', '19:20', '20:00', '20:45', '21:30', '22:10', '22:45',
];

const CANCEL_REASONS = [
  'La sala está en mantenimiento por una falla técnica del proyector.',
  'La función se reprogramó por un evento privado en la sala.',
];

function formatsAt(movie: Movie, cinema: Cinema): Format[] {
  return movie.formats.filter((f) => cinema.formats.includes(f));
}

function makeId(cinemaId: string, movieId: string, day: string, time: string, format: Format, lang: Language, room: RoomType): string {
  return [cinemaId, movieId, day, time.replace(':', ''), format, lang, room].join('~');
}

const dayCache = new Map<string, Showtime[]>();

/** Genera de forma determinista las funciones de un cine para un día. */
export function generateDay(cinemaId: string, day: string): Showtime[] {
  const key = `${cinemaId}|${day}`;
  const hit = dayCache.get(key);
  if (hit) return hit;
  const cinema = getCinema(cinemaId);
  if (!cinema) return [];
  const out: Showtime[] = [];
  const date = fromDayKey(day);
  let roomCounter = 1;

  for (const movie of getMovies()) {
    if (movie.status === 'soon') continue;
    if (fromDayKey(movie.releaseDate) > date) continue;
    const r = rng(`${cinemaId}|${movie.id}|${day}`);
    // Eventos especiales: sólo algunos días y pocos cines.
    if (movie.status === 'special' && r() > 0.38) continue;
    if (movie.status === 'now' && r() > 0.86) continue;

    const formats = formatsAt(movie, cinema);
    if (formats.length === 0) continue;
    const count = movie.status === 'special' ? 1 : 2 + Math.floor(r() * 4);
    const used = new Set<string>();
    for (let i = 0; i < count; i++) {
      let slot = pick(r, movie.durationMin > 180 ? SLOTS.slice(0, 10) : SLOTS);
      let guard = 0;
      while (used.has(slot) && guard++ < 10) slot = pick(r, SLOTS);
      if (used.has(slot)) continue;
      used.add(slot);
      const format = i === 0 ? formats[0] : pick(r, formats);
      const language = pick(r, movie.languages);
      const roomType: RoomType = cinema.roomTypes.length === 1 || format !== '2D'
        ? (cinema.roomTypes.includes('TRADICIONAL') ? 'TRADICIONAL' : cinema.roomTypes[0])
        : pick(r, cinema.roomTypes.filter((t) => t !== 'JUNIOR' || ['AA', 'A'].includes(movie.rating)));
      const [hh, mm] = slot.split(':').map(Number);
      const startsAt = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hh, mm);
      const layout = layoutFor(format, roomType);
      const roll = r();
      const occupancy = roll < 0.04 ? 1 : 0.1 + r() * 0.75;
      const cancelled = roll > 0.975;
      const seatsAvailable = Math.max(0, Math.round(layout.capacity * (1 - occupancy)));
      out.push({
        id: makeId(cinemaId, movie.id, day, slot, format, language, roomType),
        movieId: movie.id,
        cinemaId,
        startsAt: startsAt.toISOString(),
        language,
        format,
        roomType,
        room: ((roomCounter++ - 1) % 14) + 1,
        status: cancelled ? 'cancelled' : seatsAvailable === 0 ? 'soldout' : 'available',
        statusReason: cancelled ? pick(r, CANCEL_REASONS) : undefined,
        seatsTotal: layout.capacity,
        seatsAvailable,
      });
    }
  }
  out.sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  dayCache.set(key, out);
  return out;
}

export function visibleDays(): string[] {
  const today = now();
  return Array.from({ length: DAYS_AHEAD }, (_, i) => dayKey(addDays(today, i)));
}

export function findShowtime(id: string): Showtime | undefined {
  const [cinemaId, , day] = id.split('~');
  if (!cinemaId || !day) return undefined;
  return generateDay(cinemaId, day).find((s) => s.id === id);
}

export function showtimesFor(opts: { cinemaId?: string | null; movieId?: string; day?: string }): Showtime[] {
  const days = opts.day ? [opts.day] : visibleDays();
  const cinemas = opts.cinemaId ? [opts.cinemaId] : CINEMAS.map((c) => c.id);
  const out: Showtime[] = [];
  for (const c of cinemas) for (const d of days) {
    for (const s of generateDay(c, d)) if (!opts.movieId || s.movieId === opts.movieId) out.push(s);
  }
  return out;
}

export function hhmm(d: Date): string {
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}
