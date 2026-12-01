import type { CheckoutState } from '../../store/checkout';
import { totalTickets } from '../../domain/pricing';

export const STEPS = [
  { id: 'pelicula', label: 'Película', short: 'Película' },
  { id: 'funcion', label: 'Cine y horario', short: 'Horario' },
  { id: 'boletos', label: 'Boletos', short: 'Boletos' },
  { id: 'asientos', label: 'Asientos', short: 'Asientos' },
  { id: 'alimentos', label: 'Alimentos', short: 'Alimentos' },
  { id: 'revision', label: 'Revisión', short: 'Revisión' },
  { id: 'pago', label: 'Pago', short: 'Pago' },
] as const;

export type StepId = (typeof STEPS)[number]['id'];

export function stepIndex(id: StepId): number {
  return STEPS.findIndex((s) => s.id === id);
}

/** Primer paso incompleto: se usa para guiar y para impedir saltos inválidos. */
export function firstIncomplete(c: Pick<CheckoutState, 'movieId' | 'showtime' | 'tickets' | 'seats' | 'hold' | 'foodDone'>, nowMs: number): StepId {
  if (!c.movieId) return 'pelicula';
  if (!c.showtime || c.showtime.movieId !== c.movieId) return 'funcion';
  if (totalTickets(c.tickets) < 1) return 'boletos';
  if (c.seats.length !== totalTickets(c.tickets) || !c.hold || c.hold.expiresAt <= nowMs || c.seats.some((s) => !c.hold!.seats.includes(s))) return 'asientos';
  if (!c.foodDone) return 'alimentos';
  return 'revision';
}

/** Mensaje de lo que falta, en español natural (corrige "Falta(n) 1 boletos"). */
export function missingMessage(step: StepId): string {
  switch (step) {
    case 'pelicula': return 'Primero elige una película.';
    case 'funcion': return 'Primero elige cine, fecha y horario.';
    case 'boletos': return 'Primero elige cuántos boletos necesitas.';
    case 'asientos': return 'Primero confirma tus asientos.';
    case 'alimentos': return 'Primero agrega alimentos u omite ese paso.';
    default: return '';
  }
}
