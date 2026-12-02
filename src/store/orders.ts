import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { CardBrand, Format, Language, Rating, RoomType } from '../domain/types';

/** Pedido de DEMOSTRACIÓN confirmado en el entorno de prueba (no es un cobro real). */
export interface DemoOrder {
  id: string;
  idempotencyKey: string;
  createdAt: number;
  movie: { id: string; title: string; rating: Rating; durationMin: number };
  cinema: { id: string; name: string; address: string; city: string };
  showtime: { id: string; startsAt: string; format: Format; language: Language; roomType: RoomType; room: number };
  tickets: { label: string; qty: number; unitPrice: number }[];
  seats: string[];
  food: { name: string; variant: string; qty: number; subtotal: number }[];
  discounts: { label: string; amount: number }[];
  ticketsSubtotal: number;
  foodSubtotal: number;
  serviceFee: number;
  total: number;
  buyer: { name: string; email: string };
  payment: { brand: CardBrand; last4: string };
  pointsEarned: number;
  demo: true;
}

interface OrdersState {
  orders: DemoOrder[];
  add: (o: DemoOrder) => void;
  byKey: (key: string) => DemoOrder | undefined;
  update: (id: string, patch: Partial<DemoOrder>) => void;
}

export const useOrders = create<OrdersState>()(
  persist(
    (set, get) => ({
      orders: [],
      add: (o) => set((s) => ({ orders: [o, ...s.orders.filter((x) => x.id !== o.id)].slice(0, 30) })),
      byKey: (key) => get().orders.find((o) => o.idempotencyKey === key),
      update: (id, patch) => set((s) => ({ orders: s.orders.map((o) => (o.id === id ? { ...o, ...patch } : o)) })),
    }),
    { name: 'cx-orders' },
  ),
);
