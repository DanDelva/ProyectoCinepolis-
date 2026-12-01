import type { Format, Movie, RoomType, Showtime, TicketType, TicketTypeId } from './types';
import { RATINGS } from '../data/glossary';

/** Cargo por servicio por boleto (en el análisis: $79 → $86, es decir $7.00). */
export const SERVICE_FEE_PER_TICKET = 7;
export const MAX_TICKETS = 10;

const BASE: Record<TicketTypeId, number> = { general: 79, ninos: 63, senior: 63 };
const FORMAT_EXTRA: Record<Format, number> = { '2D': 0, '3D': 20, '4DX': 70, IMAX: 60, MACRO_XE: 35, SCREENX: 45 };
const ROOM_EXTRA: Record<RoomType, number> = { TRADICIONAL: 0, VIP: 110, JUNIOR: 25 };

/** Precios de DEMOSTRACIÓN basados en lo observado en Parque Puebla ($79 / $63 / $63). */
export function ticketTypesFor(s: Pick<Showtime, 'format' | 'roomType'>): TicketType[] {
  const extra = FORMAT_EXTRA[s.format] + ROOM_EXTRA[s.roomType];
  return [
    { id: 'general', label: 'Admisión General', description: 'De 12 a 59 años', price: BASE.general + extra },
    { id: 'ninos', label: 'Niños', description: 'De 3 a 11 años', price: BASE.ninos + extra },
    { id: 'senior', label: 'Tercera edad', description: '60 años o más, con credencial INAPAM', price: BASE.senior + extra },
  ];
}

/** Regla de prevención de errores: no se venden boletos de Niños para B15, C o D. */
export function ticketTypeRestriction(type: TicketTypeId, movie: Movie): string | null {
  if (type !== 'ninos') return null;
  const r = RATINGS[movie.rating];
  if (r.minAge >= 15) {
    return `No disponible: la clasificación ${r.label} es para ${r.minAge === 15 ? '15 años en adelante' : 'mayores de 18 años'}.`;
  }
  return null;
}

export type TicketCounts = Record<TicketTypeId, number>;

export const EMPTY_TICKETS: TicketCounts = { general: 0, ninos: 0, senior: 0 };

export function totalTickets(t: TicketCounts): number {
  return t.general + t.ninos + t.senior;
}

export function ticketsSubtotal(t: TicketCounts, types: TicketType[]): number {
  return types.reduce((sum, tt) => sum + tt.price * t[tt.id], 0);
}

export function serviceFee(t: TicketCounts): number {
  return totalTickets(t) * SERVICE_FEE_PER_TICKET;
}

/** Clamp seguro: sin cantidades negativas ni por encima del máximo / asientos disponibles. */
export function clampTickets(next: TicketCounts, maxTotal: number): TicketCounts {
  const out: TicketCounts = { general: Math.max(0, next.general), ninos: Math.max(0, next.ninos), senior: Math.max(0, next.senior) };
  while (totalTickets(out) > maxTotal) {
    if (out.senior > 0) out.senior--;
    else if (out.ninos > 0) out.ninos--;
    else out.general--;
  }
  return out;
}
