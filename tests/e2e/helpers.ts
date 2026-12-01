import { expect, type Page } from '@playwright/test';

/** Martes 1 de diciembre de 2026, 5:05 p. m. (hora del centro de México). */
export const NOW = new Date('2026-12-01T17:05:00-06:00');

export async function setup(page: Page, opts: { cinema?: string; demo?: Record<string, unknown>; now?: Date } = {}) {
  await page.clock.setFixedTime(opts.now ?? NOW);
  await page.addInitScript(({ cinema, demo }) => {
    if (sessionStorage.getItem('__seeded')) return;
    sessionStorage.setItem('__seeded', '1');
    localStorage.setItem('cx-demo-settings', JSON.stringify({ state: { latency: 'rapida', ...demo }, version: 0 }));
    if (cinema) localStorage.setItem('cx-preferences', JSON.stringify({ state: { cinemaId: cinema, favorites: [], recents: [cinema] }, version: 0 }));
  }, { cinema: opts.cinema ?? null, demo: opts.demo ?? {} });
}

/** Acción principal visible (panel lateral en escritorio, barra inferior en móvil). */
export function cta(page: Page, name: string | RegExp) {
  return page.getByRole('button', { name }).filter({ visible: true }).last();
}

/** Elige la primera función disponible; si el cine no tiene, usa la sugerencia de otro cine. */
export async function pickFirstShowtime(page: Page) {
  await page.waitForURL(/\/comprar\/funcion/);
  const times = page.locator('main ul button[aria-pressed]');
  await expect(page.getByText(/func\.|Sin funciones/).first()).toBeVisible();
  if ((await times.count()) === 0) {
    await page.locator('main section ul li button').filter({ hasText: /desde/ }).first().click();
  }
  await times.first().click();
  await page.waitForURL(/\/comprar\/boletos/);
}

export async function addTickets(page: Page, type: 'Admisión General' | 'Niños' | 'Tercera edad', n: number) {
  for (let i = 0; i < n; i++) await page.getByRole('button', { name: `Agregar un boleto ${type}` }).click();
}

export async function fillPayment(page: Page, card = '4242424242424242') {
  await page.getByLabel('Nombre', { exact: true }).fill('Ana');
  await page.getByLabel('Apellido').fill('López Ruiz');
  await page.getByLabel('Correo electrónico', { exact: true }).fill('ana@correo.mx');
  await page.getByLabel('Número de tarjeta').fill(card);
  await page.getByLabel('Nombre en la tarjeta').fill('ANA LOPEZ');
  await page.getByLabel('Vencimiento').fill('1230');
  await page.getByLabel('Código de seguridad', { exact: true }).fill('123');
}

/** Película → función → boletos → asientos (mejores) → sin alimentos → revisión. */
export async function reachReview(page: Page, movie: string, tickets: Partial<Record<'Admisión General' | 'Niños' | 'Tercera edad', number>> = { 'Admisión General': 1 }) {
  await page.goto(`/comprar/funcion?pelicula=${movie}`);
  await pickFirstShowtime(page);
  for (const [k, n] of Object.entries(tickets)) await addTickets(page, k as 'Niños', n!);
  await cta(page, /Elegir .*asiento/).click();
  await page.getByRole('button', { name: /Mejores asientos juntos|Mejor asiento disponible/ }).click();
  await cta(page, 'Confirmar asientos').click();
  await page.waitForURL(/alimentos/);
  await cta(page, /Continuar sin alimentos|Continuar con alimentos/).click();
  await page.waitForURL(/revision/);
}

export async function noHorizontalScroll(page: Page) {
  const { sw, cw } = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, cw: window.innerWidth }));
  expect(sw, 'sin scroll horizontal').toBeLessThanOrEqual(cw + 1);
}
