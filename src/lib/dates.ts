/** Formatos de fecha y hora unificados en español de México. */

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const MONTHS_LONG = [
  'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
  'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre',
];
const DAYS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];
const DAYS_LONG = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

export function pad(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

/** Clave de día local yyyy-mm-dd. */
export function dayKey(d: Date): string {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fromDayKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, days: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + days);
  return r;
}

export function startOfDay(d: Date): Date {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

/** Diferencia en días naturales entre dos fechas (b - a). */
export function dayDiff(a: Date, b: Date): number {
  return Math.round((startOfDay(b).getTime() - startOfDay(a).getTime()) / 86_400_000);
}

/** "Hoy", "Mañana" o el día abreviado ("Mar"). */
export function relativeDayLabel(d: Date, ref: Date): string {
  const diff = dayDiff(ref, d);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  return DAYS[d.getDay()];
}

/** "1 dic" */
export function shortDate(d: Date): string {
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "Hoy · 1 dic" */
export function chipDate(d: Date, ref: Date): string {
  return `${relativeDayLabel(d, ref)} · ${shortDate(d)}`;
}

/** "martes 1 de diciembre" */
export function longDate(d: Date): string {
  return `${DAYS_LONG[d.getDay()]} ${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`;
}

/** "martes 1 de diciembre de 2026" */
export function longDateYear(d: Date): string {
  return `${longDate(d)} de ${d.getFullYear()}`;
}

/** "Hoy, martes 1 de diciembre" o "Mañana, miércoles 2 de diciembre". */
export function friendlyDate(d: Date, ref: Date): string {
  const diff = dayDiff(ref, d);
  const base = longDate(d);
  if (diff === 0) return `Hoy, ${base}`;
  if (diff === 1) return `Mañana, ${base}`;
  return base.charAt(0).toUpperCase() + base.slice(1);
}

/** Hora en formato de 12 h con la notación recomendada por la RAE: "8:50 p. m." */
export function time12(d: Date): string {
  const h = d.getHours();
  const m = d.getMinutes();
  const suffix = h < 12 ? 'a. m.' : 'p. m.';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${pad(m)} ${suffix}`;
}

/** "2 h 05 min" */
export function duration(min: number): string {
  const h = Math.floor(min / 60);
  const m = min % 60;
  if (h === 0) return `${m} min`;
  return `${h} h ${pad(m)} min`;
}

/** "Estreno: 18 de diciembre" */
export function releaseLabel(iso: string): string {
  const d = fromDayKey(iso);
  return `${d.getDate()} de ${MONTHS_LONG[d.getMonth()]}`;
}

/** "en 25 min", "en 2 h 10 min" */
export function startsIn(ms: number): string {
  const totalMin = Math.max(0, Math.round(ms / 60_000));
  if (totalMin < 1) return 'en menos de un minuto';
  if (totalMin < 60) return `en ${totalMin} min`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m === 0 ? `en ${h} h` : `en ${h} h ${m} min`;
}

/** "09:41" para el temporizador de apartado. */
export function mmss(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000));
  return `${pad(Math.floor(s / 60))}:${pad(s % 60)}`;
}
