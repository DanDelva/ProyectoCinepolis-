import { useNavigate } from 'react-router-dom';
import type { Showtime } from '../domain/types';

/** Inicia la compra conservando la película (y la función, si ya se eligió). */
export function useStartPurchase() {
  const nav = useNavigate();
  return {
    withMovie: (movieId: string) => nav(`/comprar/funcion?pelicula=${encodeURIComponent(movieId)}`),
    withShowtime: (s: Showtime) => nav(`/comprar/boletos?funcion=${encodeURIComponent(s.id)}`),
  };
}
