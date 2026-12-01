import { beforeEach, describe, expect, it } from 'vitest';
import { useCheckout } from '../../src/store/checkout';
import type { Showtime } from '../../src/domain/types';

const st = (id: string): Showtime => ({ id, movieId: 'orbita-cero', cinemaId: 'parque-puebla', startsAt: new Date().toISOString(), language: 'ESP', format: '2D', roomType: 'TRADICIONAL', room: 1, status: 'available', seatsTotal: 100, seatsAvailable: 50 });

describe('carrito persistente', () => {
  beforeEach(() => useCheckout.getState().reset());
  it('nunca hay más asientos que boletos', () => {
    const c = useCheckout.getState();
    c.setShowtime(st('a'));
    c.setTickets({ general: 3, ninos: 0, senior: 0 });
    c.setSeats(['A1', 'A2', 'A3']);
    useCheckout.getState().setTickets({ general: 1, ninos: 0, senior: 0 });
    expect(useCheckout.getState().seats).toEqual(['A1']);
    expect(useCheckout.getState().notice).toMatch(/Liberamos los asientos A2, A3/);
  });
  it('cambiar de función conserva boletos y alimentos y libera asientos', () => {
    const c = useCheckout.getState();
    c.setShowtime(st('a'));
    c.setTickets({ general: 2, ninos: 1, senior: 0 });
    c.setFoodQty('refresco:md', 2);
    c.setSeats(['B1', 'B2', 'B3']);
    useCheckout.getState().setShowtime(st('b'));
    const s = useCheckout.getState();
    expect(s.tickets).toEqual({ general: 2, ninos: 1, senior: 0 });
    expect(s.food).toEqual({ 'refresco:md': 2 });
    expect(s.seats).toEqual([]);
    expect(s.notice).toMatch(/conservamos tus boletos/);
  });
  it('con un boleto, tocar otro asiento lo reemplaza; con varios, no excede', () => {
    const c = useCheckout.getState();
    c.setTickets({ general: 1, ninos: 0, senior: 0 });
    c.toggleSeat('A1'); useCheckout.getState().toggleSeat('A2');
    expect(useCheckout.getState().seats).toEqual(['A2']);
    useCheckout.getState().setTickets({ general: 2, ninos: 0, senior: 0 });
    useCheckout.getState().toggleSeat('A3'); useCheckout.getState().toggleSeat('A4');
    expect(useCheckout.getState().seats).toEqual(['A2', 'A3']);
  });
  it('cantidades de alimentos sin negativos', () => {
    useCheckout.getState().setFoodQty('agua:unico', -1);
    expect(useCheckout.getState().food).toEqual({});
  });
});
