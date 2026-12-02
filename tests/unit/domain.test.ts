import { describe, expect, it } from 'vitest';
import { chipDate, duration, time12, friendlyDate } from '../../src/lib/dates';
import { money, normalize, plural } from '../../src/lib/format';
import { showtimeAvailability, suggestAlternatives } from '../../src/domain/availability';
import { clampTickets, serviceFee, ticketTypeRestriction, ticketTypesFor } from '../../src/domain/pricing';
import { evaluatePromo, isValidCode } from '../../src/domain/promotions';
import { computeTotals } from '../../src/domain/order';
import { getPromotion } from '../../src/data/promotions';
import { getMovie, getMovies } from '../../src/data/movies';
import { cardBrand, cardNumberError, expiryError, formatCardNumber, luhn } from '../../src/lib/card';
import { emailError, suggestEmail } from '../../src/lib/email';
import { generateDay, showtimesFor } from '../../src/services/showtimes';
import { bestContiguous, buildSeatMap } from '../../src/services/seats';
import { firstIncomplete, missingMessage } from '../../src/components/checkout/flow';
import type { Account, Showtime } from '../../src/domain/types';

const st = (over: Partial<Showtime> = {}): Showtime => ({
  id: 'x', movieId: 'orbita-cero', cinemaId: 'parque-puebla', startsAt: new Date(2026, 11, 1, 20, 0).toISOString(),
  language: 'ESP', format: '2D', roomType: 'TRADICIONAL', room: 1, status: 'available', seatsTotal: 176, seatsAvailable: 80, ...over,
});
const acct: Account = { name: 'Ana', email: 'a@b.mx', points: 0, level: 'Club', birthMonth: 12 };

describe('fechas y textos en español de México', () => {
  it('formatea hora con a. m. / p. m.', () => {
    expect(time12(new Date(2026, 11, 1, 20, 50))).toBe('8:50 p. m.');
    expect(time12(new Date(2026, 11, 1, 0, 5))).toBe('12:05 a. m.');
    expect(time12(new Date(2026, 11, 1, 12, 0))).toBe('12:00 p. m.');
  });
  it('usa un solo formato de fecha: "Hoy · 1 dic"', () => {
    const ref = new Date(2026, 11, 1, 10);
    expect(chipDate(new Date(2026, 11, 1), ref)).toBe('Hoy · 1 dic');
    expect(chipDate(new Date(2026, 11, 2), ref)).toBe('Mañana · 2 dic');
    expect(chipDate(new Date(2026, 11, 3), ref)).toBe('Jue · 3 dic');
    expect(friendlyDate(new Date(2026, 11, 1), ref)).toBe('Hoy, martes 1 de diciembre');
  });
  it('duración y moneda', () => {
    expect(duration(85)).toBe('1 h 25 min');
    expect(duration(45)).toBe('45 min');
    expect(money(79)).toBe('$79.00');
  });
  it('plurales correctos (no "Falta(n) 1 boletos")', () => {
    expect(plural(1, 'boleto')).toBe('1 boleto');
    expect(plural(2, 'asiento')).toBe('2 asientos');
    expect(plural(3, 'función', 'funciones')).toBe('3 funciones');
    expect(missingMessage('asientos')).not.toMatch(/\(n\)/);
  });
  it('búsqueda sin acentos', () => {
    expect(normalize('Angelópolis')).toBe(normalize('angelopolis'));
  });
});

describe('disponibilidad de funciones (Observación 1)', () => {
  const at = (h: number, m = 0) => new Date(2026, 11, 1, h, m).getTime();
  it('bloquea funciones que ya comenzaron', () => {
    const a = showtimeAvailability(st(), at(20, 0));
    expect(a.ok).toBe(false);
    if (!a.ok) expect(a.code).toBe('started');
    expect(showtimeAvailability(st(), at(19, 59)).ok).toBe(true);
  });
  it('explica agotadas y canceladas', () => {
    const s = showtimeAvailability(st({ status: 'soldout', seatsAvailable: 0 }), at(10));
    expect(!s.ok && s.code).toBe('soldout');
    const c = showtimeAvailability(st({ status: 'cancelled', statusReason: 'Mantenimiento' }), at(10));
    expect(!c.ok && c.message).toBe('Mantenimiento');
  });
  it('avisa "empieza pronto" con 20 min o menos', () => {
    const a = showtimeAvailability(st(), at(19, 45));
    expect(a.ok && a.startingSoon).toBe(true);
  });
  it('sugiere alternativas comprables, primero mismo cine y mismo día', () => {
    const failed = st({ id: 'f' });
    const all = [
      st({ id: 'otro-cine', cinemaId: 'angelopolis', startsAt: new Date(2026, 11, 1, 21).toISOString() }),
      st({ id: 'mismo', startsAt: new Date(2026, 11, 1, 22).toISOString() }),
      st({ id: 'pasada', startsAt: new Date(2026, 11, 1, 18).toISOString() }),
      st({ id: 'manana', startsAt: new Date(2026, 11, 2, 15).toISOString() }),
    ];
    const r = suggestAlternatives(failed, all, at(20, 1));
    expect(r.map((s) => s.id)).toEqual(['mismo', 'manana', 'otro-cine']);
  });
});

describe('boletos y precios', () => {
  it('precios base observados en el análisis', () => {
    const t = ticketTypesFor({ format: '2D', roomType: 'TRADICIONAL' });
    expect(t.map((x) => [x.label, x.price])).toEqual([['Admisión General', 79], ['Niños', 63], ['Tercera edad', 63]]);
  });
  it('no vende boletos de Niños para B15/C', () => {
    expect(ticketTypeRestriction('ninos', getMovie('linea-de-fuego')!)).toMatch(/B15/);
    expect(ticketTypeRestriction('ninos', getMovie('casa-de-los-ecos')!)).toMatch(/18/);
    expect(ticketTypeRestriction('ninos', getMovie('patrulla-peluda')!)).toBeNull();
  });
  it('sin cantidades negativas ni excedentes', () => {
    expect(clampTickets({ general: -2, ninos: 0, senior: 0 }, 10)).toEqual({ general: 0, ninos: 0, senior: 0 });
    expect(clampTickets({ general: 8, ninos: 3, senior: 2 }, 10)).toEqual({ general: 8, ninos: 2, senior: 0 });
  });
  it('cargo por servicio de $7 por boleto (H-01)', () => {
    expect(serviceFee({ general: 1, ninos: 0, senior: 0 })).toBe(7);
    const t = computeTotals({ showtime: st(), movie: getMovie('orbita-cero')!, tickets: { general: 1, ninos: 0, senior: 0 }, food: {}, ticketPromo: null, foodPromoId: null, account: null, cardBrand: null });
    expect(t.total).toBe(86); // $79 + $7, como en el análisis
  });
  it('total con alimentos y familia', () => {
    const t = computeTotals({ showtime: st(), movie: getMovie('patrulla-peluda')!, tickets: { general: 2, ninos: 2, senior: 1 }, food: { 'combo-familiar:unico': 1 }, ticketPromo: null, foodPromoId: null, account: null, cardBrand: null });
    expect(t.ticketsSubtotal).toBe(79 * 2 + 63 * 3);
    expect(t.total).toBe(79 * 2 + 63 * 3 + 555 + 35);
  });
});

describe('promociones', () => {
  const ctx = (o: Partial<Parameters<typeof evaluatePromo>[1]> = {}) => ({
    account: null, showtime: st(), movie: getMovie('orbita-cero')!, tickets: { general: 2, ninos: 0, senior: 0 }, generalPrice: 79,
    appliedPromoId: null, codes: [], cardBrand: null, combosSubtotal: 0, appliedFoodPromoId: null, ...o,
  });
  it('Martes 2x1 requiere cuenta, martes y 2 boletos', () => {
    const p = getPromotion('martes-2x1')!;
    expect(evaluatePromo(p, ctx()).state).toBe('requires-account');
    expect(evaluatePromo(p, ctx({ account: acct })).state).toBe('available'); // 1 dic 2026 es martes
    expect(evaluatePromo(p, ctx({ account: acct, showtime: st({ startsAt: new Date(2026, 11, 2, 20).toISOString() }) })).state).toBe('not-applicable');
    const applied = evaluatePromo(p, ctx({ account: acct, appliedPromoId: 'martes-2x1' }));
    expect(applied).toMatchObject({ state: 'applied', discount: 79 });
  });
  it('Mastercard 2x1 se invalida con otra tarjeta', () => {
    const p = getPromotion('mastercard-2x1')!;
    expect(evaluatePromo(p, ctx({ appliedPromoId: 'mastercard-2x1', cardBrand: 'visa' })).state).toBe('invalid');
    expect(evaluatePromo(p, ctx({ appliedPromoId: 'mastercard-2x1', cardBrand: 'mastercard' })).discount).toBe(79);
  });
  it('Cinepass: cada código válido cubre un boleto', () => {
    const p = getPromotion('cinepass')!;
    expect(isValidCode('cinepass', 'cinepass-1001')).toBe(true);
    expect(isValidCode('cinepass', 'CINE-1')).toBe(false);
    const r = evaluatePromo(p, ctx({ appliedPromoId: 'cinepass', codes: ['CINEPASS-1001', 'CINEPASS-1002', 'CINEPASS-1003'] }));
    expect(r.discount).toBe(158);
    expect(r.reason).toMatch(/no se usará/);
  });
  it('Combo Lunes no aplica un martes', () => {
    expect(evaluatePromo(getPromotion('combo-lunes')!, ctx({ account: acct })).state).toBe('not-applicable');
  });
});

describe('datos generados y asientos', () => {
  it('genera funciones deterministas', () => {
    const day = '2026-12-01';
    expect(generateDay('parque-puebla', day)).toEqual(generateDay('parque-puebla', day));
    expect(showtimesFor({ cinemaId: 'parque-puebla' }).length).toBeGreaterThan(20);
  });
  it('el mapa coincide con los asientos disponibles', () => {
    const s = generateDay('perisur', '2026-12-02').find((x) => x.status === 'available')!;
    const map = buildSeatMap(s);
    expect(map.seats.filter((x) => x.state === 'available').length).toBe(s.seatsAvailable);
    expect(map.seats.some((x) => x.kind === 'wheelchair')).toBe(true);
  });
  it('sugiere asientos contiguos disponibles', () => {
    const s = generateDay('perisur', '2026-12-02').find((x) => x.seatsAvailable > 60)!;
    const map = buildSeatMap(s);
    const ids = bestContiguous(map, 2)!;
    expect(ids).toHaveLength(2);
    const [a, b] = ids.map((id) => map.seats.find((x) => x.id === id)!);
    expect(a.row).toBe(b.row);
    expect(b.number - a.number).toBe(1);
    expect([a, b].every((x) => x.state === 'available')).toBe(true);
  });
  it('películas próximas no tienen funciones', () => {
    const soon = getMovies().filter((m) => m.status === 'soon').map((m) => m.id);
    expect(showtimesFor({}).some((s) => soon.includes(s.movieId))).toBe(false);
  });
});

describe('guardas del flujo', () => {
  const base = { movieId: 'orbita-cero', showtime: st(), tickets: { general: 2, ninos: 0, senior: 0 }, seats: ['A1', 'A2'], hold: { expiresAt: 2e12, seats: ['A1', 'A2'] }, foodDone: true };
  it('detecta el primer paso incompleto', () => {
    expect(firstIncomplete({ ...base, movieId: null }, 0)).toBe('pelicula');
    expect(firstIncomplete({ ...base, tickets: { general: 0, ninos: 0, senior: 0 } }, 0)).toBe('boletos');
    expect(firstIncomplete({ ...base, seats: ['A1'] }, 0)).toBe('asientos');
    expect(firstIncomplete({ ...base, hold: { expiresAt: 10, seats: ['A1', 'A2'] } }, 100)).toBe('asientos');
    expect(firstIncomplete({ ...base, foodDone: false }, 0)).toBe('alimentos');
    expect(firstIncomplete(base, 0)).toBe('revision');
  });
});

describe('tarjetas de prueba', () => {
  it('valida número, marca y vencimiento', () => {
    expect(luhn('4242 4242 4242 4242')).toBe(true);
    expect(luhn('4242 4242 4242 4241')).toBe(false);
    expect(cardBrand('5555555555554444')).toBe('mastercard');
    expect(expiryError('12/30', new Date(2026, 11, 1))).toBeNull();
    expect(expiryError('11/26', new Date(2026, 11, 1))).toMatch(/vencida/);
    expect(expiryError('13/30', new Date(2026, 11, 1))).toMatch(/mes/);
  });
});

describe('número de tarjeta con los dígitos necesarios', () => {
  it('dice cuántos dígitos faltan según la marca', () => {
    expect(cardNumberError('')).toMatch(/Escribe el número/);
    expect(cardNumberError('4242 4242 4242')).toBe('Faltan 4 dígitos: llevas 12 de 16.');
    expect(cardNumberError('4242 4242 4242 424')).toBe('Falta 1 dígito: llevas 15 de 16.');
    expect(cardNumberError('3782 822463 1000')).toBe('Falta 1 dígito: llevas 14 de 15.');
    expect(cardNumberError('6011 1111 1111 1117')).toMatch(/Sólo aceptamos/);
    expect(cardNumberError('4242 4242 4242 4241')).toMatch(/no es válido/);
    expect(cardNumberError('4242 4242 4242 4242')).toBeNull();
    expect(cardNumberError('3782 822463 10005')).toBeNull();
  });
  it('no deja escribir más dígitos de los que lleva la marca', () => {
    expect(formatCardNumber('42424242424242429999')).toBe('4242 4242 4242 4242');
    expect(formatCardNumber('3782822463100059')).toBe('3782 822463 10005');
  });
});

describe('validación del correo', () => {
  it('acepta correos válidos', () => {
    for (const e of ['ana@correo.mx', 'ana.lopez+cine@gmail.com', 'a_b-c@sub.dominio.com.mx']) expect(emailError(e)).toBeNull();
  });
  it('explica exactamente qué está mal', () => {
    expect(emailError('')).toMatch(/Escribe tu correo/);
    expect(emailError('ana lopez@gmail.com')).toMatch(/espacios/);
    expect(emailError('anagmail.com')).toMatch(/Falta la @/);
    expect(emailError('ana@@gmail.com')).toMatch(/una @/);
    expect(emailError('@gmail.com')).toMatch(/antes de la @/);
    expect(emailError('ana@')).toMatch(/Falta el dominio/);
    expect(emailError('ana@gmail')).toMatch(/terminación/);
    expect(emailError('ana@gmail.c')).toMatch(/al menos 2 letras/);
    expect(emailError('ana@gmail..com')).toMatch(/no es válido/);
    expect(emailError('ana..lopez@gmail.com')).toMatch(/puntos/);
    expect(emailError('añá@gmail.com')).toMatch(/sólo se permiten/);
  });
  it('sugiere correcciones de dominios frecuentes', () => {
    expect(suggestEmail('ana@gmial.com')).toBe('ana@gmail.com');
    expect(suggestEmail('ana@hotmail.con')).toBe('ana@hotmail.com');
    expect(suggestEmail('ana@gmail.com')).toBeNull();
  });
});
