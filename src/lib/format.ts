/** Moneda, plurales y texto. */

const mxn = new Intl.NumberFormat('es-MX', { style: 'currency', currency: 'MXN', minimumFractionDigits: 2 });

/** "$79.00" */
export function money(n: number): string {
  return mxn.format(n).replace('MXN', '').trim();
}

/** plural(1, 'boleto') → "1 boleto"; plural(2, 'asiento') → "2 asientos". */
export function plural(n: number, singular: string, pluralForm?: string): string {
  const p = pluralForm ?? (/[aeiouáéíóú]$/i.test(singular) ? `${singular}s` : `${singular}es`);
  return `${n} ${n === 1 ? singular : p}`;
}

/** faltan(1, 'asiento') → "Falta 1 asiento"; faltan(5, 'asiento') → "Faltan 5 asientos" (el verbo concuerda). */
export function faltan(n: number, singular: string, pluralForm?: string): string {
  return `${n === 1 ? 'Falta' : 'Faltan'} ${plural(n, singular, pluralForm)}`;
}

/** Normaliza para búsquedas: sin acentos, minúsculas. "Angelópolis" ≈ "angelopolis". */
export function normalize(s: string): string {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
}

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}
