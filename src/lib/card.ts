import type { CardBrand } from '../domain/types';

export function digitsOnly(s: string): string {
  return s.replace(/\D/g, '');
}

export function luhn(num: string): boolean {
  const d = digitsOnly(num);
  if (d.length < 13 || d.length > 19) return false;
  let sum = 0;
  let dbl = false;
  for (let i = d.length - 1; i >= 0; i--) {
    let n = Number(d[i]);
    if (dbl) { n *= 2; if (n > 9) n -= 9; }
    sum += n;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}

export function cardBrand(num: string): CardBrand {
  const d = digitsOnly(num);
  if (/^4/.test(d)) return 'visa';
  if (/^(5[1-5]|2[2-7])/.test(d)) return 'mastercard';
  if (/^3[47]/.test(d)) return 'amex';
  return 'desconocida';
}

/** Dígitos que necesita cada marca: American Express 15; Visa y Mastercard 16. */
export function cardLength(brand: CardBrand): number {
  return brand === 'amex' ? 15 : 16;
}

/** Mensaje preciso de lo que le falta al número de tarjeta, o null si es válido. */
export function cardNumberError(num: string): string | null {
  const d = digitsOnly(num);
  if (!d) return 'Escribe el número de tarjeta.';
  const brand = cardBrand(d);
  if (brand === 'desconocida') return 'Sólo aceptamos Visa (empieza con 4), Mastercard (5) o American Express (3).';
  const need = cardLength(brand);
  if (d.length < need) {
    const n = need - d.length;
    return `${n === 1 ? 'Falta 1 dígito' : `Faltan ${n} dígitos`}: llevas ${d.length} de ${need}.`;
  }
  if (!luhn(d)) return 'El número no es válido. Revisa que lo hayas copiado bien.';
  return null;
}

/** "4242 4242 4242 4242" / Amex "3782 822463 10005". No admite más dígitos de los que lleva la marca. */
export function formatCardNumber(raw: string): string {
  const d = digitsOnly(raw).slice(0, cardLength(cardBrand(raw)));
  if (cardBrand(d) === 'amex') return [d.slice(0, 4), d.slice(4, 10), d.slice(10, 15)].filter(Boolean).join(' ');
  return d.replace(/(\d{4})(?=\d)/g, '$1 ');
}

export function formatExpiry(raw: string): string {
  const d = digitsOnly(raw).slice(0, 4);
  return d.length > 2 ? `${d.slice(0, 2)}/${d.slice(2)}` : d;
}

/** Valida MM/AA contra la fecha actual. */
export function expiryError(value: string, ref: Date): string | null {
  const m = /^(\d{2})\/(\d{2})$/.exec(value);
  if (!m) return 'Escribe la fecha como MM/AA.';
  const month = Number(m[1]);
  const year = 2000 + Number(m[2]);
  if (month < 1 || month > 12) return 'El mes debe estar entre 01 y 12.';
  const endOfMonth = new Date(year, month, 0, 23, 59, 59);
  if (endOfMonth < ref) return 'La tarjeta está vencida.';
  return null;
}

export function last4(num: string): string {
  return digitsOnly(num).slice(-4);
}

export const BRAND_LABEL: Record<CardBrand, string> = {
  visa: 'Visa', mastercard: 'Mastercard', amex: 'American Express', desconocida: 'Tarjeta',
};

/** Tarjetas del ENTORNO DE PRUEBA. Ninguna otra tarjeta se acepta en la demostración. */
export const TEST_CARDS = [
  { number: '4242 4242 4242 4242', brand: 'Visa', result: 'Pago aprobado' },
  { number: '5555 5555 5555 4444', brand: 'Mastercard', result: 'Pago aprobado (activa Mastercard 2x1)' },
  { number: '4000 0000 0000 0002', brand: 'Visa', result: 'Pago rechazado: fondos insuficientes' },
] as const;
