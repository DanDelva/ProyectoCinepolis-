import { useMemo } from 'react';
import { useCheckout } from '../store/checkout';
import { useAccount } from '../store/account';
import { computeTotals } from '../domain/order';
import { getMovie } from '../data/movies';
import { getCinema } from '../data/cinemas';
import type { CardBrand } from '../domain/types';

/** Totales del pedido actual (misma cifra en carrito, revisión y pago). */
export function useOrder(cardBrand: CardBrand | null = null) {
  const c = useCheckout();
  const account = useAccount((s) => s.account);
  const movie = getMovie(c.movieId ?? c.showtime?.movieId);
  const cinema = getCinema(c.showtime?.cinemaId);
  const totals = useMemo(
    () => computeTotals({ showtime: c.showtime, movie: movie ?? null, tickets: c.tickets, food: c.food, ticketPromo: c.ticketPromo, foodPromoId: c.foodPromoId, account, cardBrand }),
    [c.showtime, movie, c.tickets, c.food, c.ticketPromo, c.foodPromoId, account, cardBrand],
  );
  return { checkout: c, movie, cinema, totals, account };
}
