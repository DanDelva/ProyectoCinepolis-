import type { Format, RoomType, Seat, SeatMap, Showtime } from '../domain/types';
import { rng } from '../lib/random';

interface Layout {
  rows: string[];
  /** Asientos por fila (numerados 1..n). */
  perRow: number;
  /** Después de qué número de asiento hay un pasillo. */
  aisles: number[];
  capacity: number;
}

const LETTERS = 'ABCDEFGHIJKLMNOP'.split('');

export function layoutFor(format: Format, roomType: RoomType): Layout {
  let rows: number; let perRow: number; let aisles: number[];
  if (roomType === 'VIP') { rows = 6; perRow = 10; aisles = [2, 8]; }
  else if (roomType === 'JUNIOR') { rows = 8; perRow = 12; aisles = [6]; }
  else if (format === 'IMAX' || format === 'MACRO_XE' || format === 'SCREENX') { rows = 14; perRow = 22; aisles = [5, 17]; }
  else if (format === '4DX') { rows = 8; perRow = 16; aisles = [4, 12]; }
  else { rows = 11; perRow = 16; aisles = [4, 12]; }
  return { rows: LETTERS.slice(0, rows), perRow, aisles, capacity: rows * perRow };
}

/**
 * Mapa de asientos determinista. Los ocupados se derivan de la ocupación de la
 * función para que el número coincida con "asientos disponibles" de la cartelera.
 */
export function buildSeatMap(s: Showtime, extraOccupied: Iterable<string> = []): SeatMap {
  const layout = layoutFor(s.format, s.roomType);
  const r = rng(`seats|${s.id}`);
  const seats: Seat[] = [];
  const middleStart = Math.floor(layout.perRow / 2) - 1;

  for (const row of layout.rows) {
    let col = 0;
    for (let n = 1; n <= layout.perRow; n++) {
      col++;
      let kind: Seat['kind'] = 'standard';
      // Espacios para silla de ruedas en la última fila, con asiento de acompañante a un lado.
      if (row === layout.rows[layout.rows.length - 1]) {
        if (n === middleStart || n === middleStart + 3) kind = 'wheelchair';
        else if (n === middleStart + 1 || n === middleStart + 2) kind = 'companion';
      }
      seats.push({ id: `${row}${n}`, row, number: n, kind, state: 'available', col });
      if (layout.aisles.includes(n)) col++;
    }
  }

  // Ocupación: se llenan primero los asientos centrales (más realista) con ruido determinista.
  const target = s.seatsTotal - s.seatsAvailable;
  // Los espacios accesibles casi siempre quedan libres (se venden al final).
  const scored = seats
    .filter((seat) => seat.kind === 'standard')
    .map((seat) => {
      const center = (layout.perRow + 1) / 2;
      const rowIdx = layout.rows.indexOf(seat.row);
      const centrality = 1 - Math.abs(seat.number - center) / center;
      const rowPref = 1 - Math.abs(rowIdx - layout.rows.length * 0.6) / layout.rows.length;
      return { seat, score: centrality * 0.6 + rowPref * 0.4 + r() * 0.7 };
    })
    .sort((a, b) => b.score - a.score);
  for (let i = 0; i < target && i < scored.length; i++) scored[i].seat.state = 'occupied';

  const extra = new Set(extraOccupied);
  for (const seat of seats) if (extra.has(seat.id)) seat.state = 'occupied';

  const columns = layout.perRow + layout.aisles.length;
  return { showtimeId: s.id, rows: layout.rows, columns, seats };
}

/** Sugiere los mejores N asientos contiguos disponibles (centro de la sala, filas medias). */
export function bestContiguous(map: SeatMap, n: number): string[] | null {
  if (n <= 0) return null;
  const rowsByPref = [...map.rows].sort((a, b) => {
    const ideal = map.rows.length * 0.6;
    return Math.abs(map.rows.indexOf(a) - ideal) - Math.abs(map.rows.indexOf(b) - ideal);
  });
  for (const row of rowsByPref) {
    const rowSeats = map.seats.filter((s) => s.row === row && s.kind === 'standard').sort((a, b) => a.number - b.number);
    let best: { ids: string[]; dist: number } | null = null;
    for (let i = 0; i + n <= rowSeats.length; i++) {
      const block = rowSeats.slice(i, i + n);
      const contiguous = block.every((s, k) => s.state === 'available' && (k === 0 || (s.number === block[k - 1].number + 1 && s.col === block[k - 1].col + 1)));
      if (!contiguous) continue;
      const mid = (block[0].col + block[block.length - 1].col) / 2;
      const dist = Math.abs(mid - (map.columns + 1) / 2);
      if (!best || dist < best.dist) best = { ids: block.map((s) => s.id), dist };
    }
    if (best) return best.ids;
  }
  return null;
}
