import type { Account, CardBrand, FoodProduct, Movie, Showtime, TicketType, TicketTypeId } from './types';
import { serviceFee, ticketsSubtotal, ticketTypesFor, totalTickets, type TicketCounts } from './pricing';
import { evaluatePromo, type PromoEvaluation } from './promotions';
import { FOOD } from '../data/food';
import { PROMOTIONS, getPromotion } from '../data/promotions';

export interface FoodLine {
  key: string;
  product: FoodProduct;
  variantLabel: string;
  unitPrice: number;
  qty: number;
  subtotal: number;
}

export interface TicketLine {
  type: TicketType;
  qty: number;
  subtotal: number;
}

export interface OrderTotals {
  ticketTypes: TicketType[];
  ticketLines: TicketLine[];
  ticketCount: number;
  ticketsSubtotal: number;
  foodLines: FoodLine[];
  foodSubtotal: number;
  serviceFee: number;
  discounts: { promoId: string; label: string; amount: number }[];
  discountTotal: number;
  total: number;
  promoEvaluations: Record<string, PromoEvaluation>;
  pointsToEarn: number;
}

export interface OrderInput {
  showtime: Showtime | null;
  movie: Movie | null;
  tickets: TicketCounts;
  food: Record<string, number>;
  ticketPromo: { id: string; codes: string[] } | null;
  foodPromoId: string | null;
  account: Account | null;
  cardBrand: CardBrand | null;
}

export function foodLines(food: Record<string, number>): FoodLine[] {
  const lines: FoodLine[] = [];
  for (const [key, qty] of Object.entries(food)) {
    if (qty <= 0) continue;
    const [pid, vid] = key.split(':');
    const product = FOOD.find((f) => f.id === pid);
    const variant = product?.variants.find((v) => v.id === vid);
    if (!product || !variant) continue;
    lines.push({ key, product, variantLabel: variant.label, unitPrice: variant.price, qty, subtotal: variant.price * qty });
  }
  return lines;
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/** Fuente única de verdad para el total: la usan carrito, revisión, pago y confirmación. */
export function computeTotals(input: OrderInput): OrderTotals {
  const types = input.showtime ? ticketTypesFor(input.showtime) : ticketTypesFor({ format: '2D', roomType: 'TRADICIONAL' });
  const ticketLines = types
    .map((type) => ({ type, qty: input.tickets[type.id as TicketTypeId], subtotal: type.price * input.tickets[type.id as TicketTypeId] }))
    .filter((l) => l.qty > 0);
  const tSub = ticketsSubtotal(input.tickets, types);
  const fLines = foodLines(input.food);
  const fSub = fLines.reduce((s, l) => s + l.subtotal, 0);
  const combosSubtotal = fLines.filter((l) => l.product.category === 'combos').reduce((s, l) => s + l.subtotal, 0);
  const fee = serviceFee(input.tickets);

  const ctx = {
    account: input.account,
    showtime: input.showtime,
    movie: input.movie,
    tickets: input.tickets,
    generalPrice: types.find((t) => t.id === 'general')!.price,
    appliedPromoId: input.ticketPromo?.id ?? null,
    codes: input.ticketPromo?.codes ?? [],
    cardBrand: input.cardBrand,
    combosSubtotal,
    appliedFoodPromoId: input.foodPromoId,
  };
  const promoEvaluations: Record<string, PromoEvaluation> = {};
  for (const p of PROMOTIONS) promoEvaluations[p.id] = evaluatePromo(p, ctx);

  const discounts: OrderTotals['discounts'] = [];
  for (const id of [input.ticketPromo?.id, input.foodPromoId]) {
    if (!id) continue;
    const ev = promoEvaluations[id];
    if (ev?.state === 'applied' && ev.discount > 0) {
      discounts.push({ promoId: id, label: getPromotion(id)?.name ?? id, amount: round2(ev.discount) });
    }
  }
  const discountTotal = round2(discounts.reduce((s, d) => s + d.amount, 0));
  const total = round2(Math.max(0, tSub + fSub + fee - discountTotal));
  return {
    ticketTypes: types,
    ticketLines,
    ticketCount: totalTickets(input.tickets),
    ticketsSubtotal: tSub,
    foodLines: fLines,
    foodSubtotal: fSub,
    serviceFee: fee,
    discounts,
    discountTotal,
    total,
    promoEvaluations,
    pointsToEarn: input.account ? pointsFor(total) : 0,
  };
}

/** Puntos Club Cinépolis que genera una compra (10 % del total). Se usa también para mostrar a los invitados lo que ganarían. */
export function pointsFor(total: number): number {
  return Math.floor(total * 0.1);
}
