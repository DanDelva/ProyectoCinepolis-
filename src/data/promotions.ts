import type { Promotion } from '../domain/types';

/**
 * Promociones de DEMOSTRACIÓN inspiradas en las observadas en el análisis
 * (Martes 2x1, Mastercard 2x1, Cinepass, Folios, Combo Lunes, Cumpleaños).
 * Las reglas viven en domain/promotions.ts.
 */
export const PROMOTIONS: Promotion[] = [
  {
    id: 'martes-2x1', name: 'Martes 2x1', short: '2x1 en Admisión General los martes',
    description: 'Paga un boleto de Admisión General y el segundo es gratis en funciones de martes.',
    validity: 'Todos los martes', kind: 'tickets', requiresAccount: true, requiresCode: false,
    restrictions: ['Sólo funciones en martes', 'Requiere cuenta Club Cinépolis', 'Aplica en salas tradicionales', 'Mínimo 2 boletos de Admisión General'],
  },
  {
    id: 'mastercard-2x1', name: 'Mastercard 2x1', short: '2x1 pagando con Mastercard',
    description: 'Obtén 2x1 en Admisión General al pagar con una tarjeta Mastercard participante.',
    validity: 'Hasta el 31 de diciembre', kind: 'tickets', requiresAccount: false, requiresCode: false, requiresCardBrand: 'mastercard',
    restrictions: ['Pago con tarjeta Mastercard', 'Mínimo 2 boletos de Admisión General', 'No aplica en VIP'],
  },
  {
    id: 'cinepass', name: 'Cinepass', short: 'Canjea un pase prepagado',
    description: 'Cada código Cinepass cubre un boleto de Admisión General.',
    validity: 'Según la vigencia impresa en tu pase', kind: 'tickets', requiresAccount: false, requiresCode: true,
    restrictions: ['Un código por boleto', 'No aplica en funciones especiales'],
  },
  {
    id: 'folios', name: 'Folios', short: 'Canjea folios de empresa o regalo',
    description: 'Los folios corporativos o de regalo cubren boletos de Admisión General.',
    validity: 'Según la vigencia de tu folio', kind: 'tickets', requiresAccount: false, requiresCode: true,
    restrictions: ['Un folio por boleto', 'No combinable con otras promociones de boletos'],
  },
  {
    id: 'cumpleanos', name: 'Cumpleaños 2x1', short: '2x1 en tu mes de cumpleaños',
    description: 'Durante tu mes de cumpleaños obtienes 2x1 en Admisión General.',
    validity: 'Durante tu mes de cumpleaños', kind: 'tickets', requiresAccount: true, requiresCode: false,
    restrictions: ['Requiere cuenta Club Cinépolis', 'Válido en tu mes de cumpleaños', 'Mínimo 2 boletos de Admisión General'],
  },
  {
    id: 'combo-lunes', name: 'Combo Lunes', short: '20 % en combos los lunes',
    description: 'Descuento del 20 % en combos para funciones de lunes.',
    validity: 'Todos los lunes', kind: 'food', requiresAccount: true, requiresCode: false,
    restrictions: ['Sólo funciones en lunes', 'Requiere cuenta Club Cinépolis', 'Aplica sólo en la categoría Combos'],
  },
];

export function getPromotion(id: string): Promotion | undefined {
  return PROMOTIONS.find((p) => p.id === id);
}

/** Códigos de prueba para la demostración (se muestran en la ayuda). */
export const DEMO_CODES = {
  cinepass: ['CINEPASS-1001', 'CINEPASS-1002', 'CINEPASS-1003'],
  folios: ['FOLIO-2026-A', 'FOLIO-2026-B'],
};
