import type { Account, CardBrand, Movie, Promotion, Showtime } from './types';
import type { TicketCounts } from './pricing';

export type PromoState = 'available' | 'requires-account' | 'not-applicable' | 'applied' | 'invalid';

export const PROMO_STATE_LABEL: Record<PromoState, string> = {
  available: 'Disponible',
  'requires-account': 'Requiere cuenta',
  'not-applicable': 'No aplicable a esta función',
  applied: 'Promoción aplicada',
  invalid: 'Promoción no válida',
};

export interface PromoContext {
  account: Account | null;
  showtime: Showtime | null;
  movie: Movie | null;
  tickets: TicketCounts;
  generalPrice: number;
  appliedPromoId: string | null;
  codes: string[];
  cardBrand: CardBrand | null;
  /** Subtotal de la categoría Combos (para Combo Lunes). */
  combosSubtotal: number;
  appliedFoodPromoId: string | null;
}

export interface PromoEvaluation {
  state: PromoState;
  reason: string;
  discount: number;
}

const VALID_CODES: Record<string, RegExp> = {
  cinepass: /^CINEPASS-\d{4}$/,
  folios: /^FOLIO-\d{4}-[A-Z]$/,
};

export function isValidCode(promoId: string, code: string): boolean {
  const re = VALID_CODES[promoId];
  return !!re && re.test(code.trim().toUpperCase());
}

function weekday(s: Showtime | null): number | null {
  return s ? new Date(s.startsAt).getDay() : null;
}

/**
 * Evalúa una promoción con mensajes explícitos para cada estado.
 * Nunca deja un estado ambiguo: si no aplica, dice por qué.
 */
export function evaluatePromo(p: Promotion, ctx: PromoContext): PromoEvaluation {
  const isApplied = p.kind === 'tickets' ? ctx.appliedPromoId === p.id : ctx.appliedFoodPromoId === p.id;
  const notApplicable = (reason: string): PromoEvaluation => ({ state: isApplied ? 'invalid' : 'not-applicable', reason, discount: 0 });

  if (p.requiresAccount && !ctx.account) {
    return { state: isApplied ? 'invalid' : 'requires-account', reason: 'Inicia sesión en Club Cinépolis para usarla. Es opcional: puedes comprar sin cuenta.', discount: 0 };
  }
  const { tickets, generalPrice, showtime, movie } = ctx;
  const day = weekday(showtime);

  switch (p.id) {
    case 'martes-2x1': {
      if (day !== 2) return notApplicable('Sólo aplica en funciones de martes.');
      if (showtime?.roomType !== 'TRADICIONAL') return notApplicable('Sólo aplica en salas tradicionales.');
      if (tickets.general < 2) return notApplicable('Agrega al menos 2 boletos de Admisión General.');
      break;
    }
    case 'mastercard-2x1': {
      if (showtime?.roomType === 'VIP') return notApplicable('No aplica en salas VIP.');
      if (tickets.general < 2) return notApplicable('Agrega al menos 2 boletos de Admisión General.');
      if (ctx.cardBrand && ctx.cardBrand !== 'mastercard' && isApplied) {
        return { state: 'invalid', reason: 'La tarjeta capturada no es Mastercard. Cambia de tarjeta o quita la promoción.', discount: 0 };
      }
      break;
    }
    case 'cumpleanos': {
      const month = showtime ? new Date(showtime.startsAt).getMonth() + 1 : null;
      if (ctx.account && month !== ctx.account.birthMonth) return notApplicable('Sólo aplica en tu mes de cumpleaños.');
      if (tickets.general < 2) return notApplicable('Agrega al menos 2 boletos de Admisión General.');
      break;
    }
    case 'cinepass':
    case 'folios': {
      if (movie?.status === 'special' && p.id === 'cinepass') return notApplicable('No aplica en eventos especiales.');
      if (tickets.general < 1) return notApplicable('Agrega al menos 1 boleto de Admisión General.');
      if (isApplied) {
        const valid = ctx.codes.filter((c) => isValidCode(p.id, c));
        if (valid.length === 0) return { state: 'invalid', reason: 'Captura un código válido.', discount: 0 };
        const covered = Math.min(valid.length, tickets.general);
        const extra = valid.length - covered;
        return {
          state: 'applied',
          reason: `${covered} ${covered === 1 ? 'boleto cubierto' : 'boletos cubiertos'}${extra > 0 ? `; ${extra} ${extra === 1 ? 'código no se usará' : 'códigos no se usarán'} porque no hay más boletos de Admisión General` : ''}.`,
          discount: covered * generalPrice,
        };
      }
      return { state: 'available', reason: 'Captura tu código al aplicarla.', discount: 0 };
    }
    case 'combo-lunes': {
      if (day !== 1) return notApplicable('Sólo aplica en funciones de lunes.');
      if (isApplied) {
        if (ctx.combosSubtotal <= 0) return { state: 'applied', reason: 'Agrega un combo en Alimentos para ver el descuento.', discount: 0 };
        return { state: 'applied', reason: '20 % de descuento en combos.', discount: Math.round(ctx.combosSubtotal * 0.2 * 100) / 100 };
      }
      return { state: 'available', reason: '20 % en la categoría Combos.', discount: 0 };
    }
  }

  // Promociones 2x1 que pasaron las validaciones.
  const free = Math.floor(tickets.general / 2);
  if (isApplied) {
    const pending = p.requiresCardBrand && ctx.cardBrand !== 'mastercard';
    return {
      state: 'applied',
      reason: `${free} ${free === 1 ? 'boleto gratis' : 'boletos gratis'} de Admisión General${pending ? '. Se confirma al pagar con tu Mastercard.' : '.'}`,
      discount: free * generalPrice,
    };
  }
  return { state: 'available', reason: `Ahorras ${free === 1 ? 'un boleto' : `${free} boletos`} de Admisión General.`, discount: 0 };
}
