import { expect, test } from '@playwright/test';
import { addTickets, cta, fillPayment, NOW, noHorizontalScroll, pickFirstShowtime, reachReview, setup } from './helpers';

test.describe('Casos límite', () => {
  test('funciones que ya comenzaron no se pueden elegir y se explican', async ({ page }) => {
    await setup(page, { cinema: 'perisur', now: new Date('2026-12-01T21:00:00-06:00') });
    await page.goto('/horarios');
    const toggle = page.getByRole('button', { name: /ya (comenzó|comenzaron) y no/ }).first();
    await expect(toggle).toBeVisible();
    await toggle.click();
    await expect(page.getByText('Ya comenzó').first()).toBeVisible();
    // Las funciones iniciadas no son botones.
    await expect(page.locator('button').getByText('Ya comenzó', { exact: true })).toHaveCount(0);
  });

  test('si la función empieza durante la compra, se ofrecen alternativas sin perder boletos', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await page.goto('/comprar/funcion?pelicula=neon-2099');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 2);
    await cta(page, 'Elegir 2 asientos').click();
    // Pasa el tiempo: la función ya inició.
    await page.clock.setFixedTime(new Date(NOW.getTime() + 12 * 3600_000));
    const dlg = page.getByRole('dialog', { name: /La función ya comenzó/ });
    await expect(dlg).toBeVisible({ timeout: 10_000 });
    await expect(dlg.getByText('conservamos tus boletos', { exact: false })).toBeVisible();
    await expect(dlg.getByText(/Horarios disponibles sugeridos/)).toBeVisible();
    await dlg.locator('ul button').first().click();
    await expect(page).toHaveURL(/asientos/);
    await expect(page.getByRole('heading', { name: 'Elige tus 2 asientos' })).toBeVisible();
  });

  test('asiento tomado por otra persona: se explica y se conserva lo demás', async ({ page }) => {
    await setup(page, { cinema: 'perisur', demo: { seatConflictOnHold: true } });
    await page.goto('/comprar/funcion?pelicula=mareas');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 2);
    await cta(page, 'Elegir 2 asientos').click();
    await page.getByRole('button', { name: 'Mejores asientos juntos' }).click();
    await cta(page, 'Confirmar asientos').click();
    await expect(page.getByText(/ya no está disponible/)).toBeVisible();
    await expect(page.getByText('Falta 1 asiento.')).toBeVisible();
    await expect(page.locator('[aria-label="Asientos seleccionados"] button[aria-label^="Quitar asiento"]')).toHaveCount(1);
    await page.locator('[role="gridcell"][aria-label$="disponible"]:not([aria-label*="silla"])').first().click();
    await cta(page, 'Confirmar asientos').click();
    await expect(page).toHaveURL(/alimentos/);
  });

  test('regresar a pasos anteriores conserva la selección y recarga sin perder estado', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await reachReview(page, 'mareas', { 'Admisión General': 2 });
    const seats = await page.locator('section', { hasText: 'Asientos' }).locator('p.font-semibold').first().textContent();
    await page.getByRole('button', { name: 'Editar boletos' }).filter({ visible: true }).first().click();
    await expect(page).toHaveURL(/boletos/);
    await page.reload();
    await expect(page.getByText('2 boletos')).toBeVisible();
    await cta(page, 'Elegir 2 asientos').click();
    for (const s of seats!.split(', ')) await expect(page.getByRole('button', { name: `Quitar asiento ${s}` }).first()).toBeVisible();
    // Bajar boletos libera el asiento sobrante con aviso.
    await page.getByRole('button', { name: 'Regresar a Boletos' }).click();
    await page.getByRole('button', { name: 'Quitar un boleto Admisión General' }).click();
    await expect(page.getByText(/Liberamos el asiento/)).toBeVisible();
  });

  test('promoción inválida: Mastercard 2x1 con tarjeta Visa', async ({ page }) => {
    await setup(page, { cinema: 'parque-puebla' });
    await page.goto('/comprar/funcion?pelicula=linea-de-fuego');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 2);
    await page.getByRole('button', { name: /Promociones, Cinepass y Folios/ }).click();
    const mc = page.locator('li', { hasText: 'Mastercard 2x1' }).first();
    await mc.getByRole('button', { name: 'Aplicar' }).click();
    await expect(mc.getByText('Promoción aplicada')).toBeVisible();
    // Código Cinepass inválido muestra el formato esperado.
    const cp = page.locator('li', { hasText: 'Cinepass' }).first();
    await cp.getByRole('button', { name: 'Capturar código' }).click();
    await cp.getByRole('textbox').fill('ABC');
    await cp.getByRole('button', { name: 'Aplicar' }).click();
    await expect(cp.getByText(/no tiene el formato correcto/)).toBeVisible();

    await cta(page, 'Elegir 2 asientos').click();
    await page.getByRole('button', { name: 'Mejores asientos juntos' }).click();
    await cta(page, 'Confirmar asientos').click();
    await cta(page, 'Continuar sin alimentos').click();
    await cta(page, /Ir a pagar/).click();
    await fillPayment(page, '4242424242424242');
    await expect(page.getByText('Promoción no válida').first()).toBeVisible();
    await expect(cta(page, /^Pagar/)).toBeDisabled();
    await page.getByRole('button', { name: /Quitar promoción/ }).click();
    await expect(cta(page, /^Pagar/)).toBeEnabled();
  });

  test('pago rechazado y doble clic: nunca se cobra dos veces', async ({ page }) => {
    await setup(page, { cinema: 'parque-puebla' });
    await reachReview(page, 'linea-de-fuego');
    await cta(page, /Ir a pagar/).click();
    await fillPayment(page, '4000000000000002');
    await cta(page, /^Pagar/).click();
    await expect(page.getByText('El banco rechazó el pago').first()).toBeVisible();
    await expect(page.getByText(/No se realizó ningún cargo/).first()).toBeVisible();
    await page.getByLabel('Número de tarjeta').fill('5555555555554444');
    await cta(page, /^Pagar/).dblclick();
    await expect(page).toHaveURL(/orden/);
    await page.goto('/mis-boletos');
    await expect(page.locator('a[href^="/orden/"]')).toHaveCount(1);
  });

  test('pago: dígitos de la tarjeta, correo validado y animación de pago aprobado', async ({ page }) => {
    await setup(page, { cinema: 'parque-puebla' });
    await reachReview(page, 'mareas');
    await cta(page, /Ir a pagar/).click();
    // Correo: el mensaje dice exactamente qué falta.
    const email = page.getByLabel('Correo electrónico', { exact: true });
    await email.fill('ana.gmail.com');
    await email.blur();
    await expect(page.getByText('Falta la @, por ejemplo nombre@gmail.com.')).toBeVisible();
    await email.fill('ana@gmial.com');
    await expect(page.getByRole('button', { name: 'ana@gmail.com' })).toBeVisible();
    await page.getByRole('button', { name: 'ana@gmail.com' }).click();
    await expect(page.getByText('Correo válido')).toBeAttached();
    // Tarjeta: contador de dígitos y límite según la marca.
    const card = page.getByLabel('Número de tarjeta');
    await card.fill('424242424242');
    await expect(page.getByText('12 de 16 dígitos')).toBeVisible();
    await card.blur();
    await expect(page.getByText('Faltan 4 dígitos: llevas 12 de 16.')).toBeVisible();
    await card.fill('42424242424242429999');
    await expect(card).toHaveValue('4242 4242 4242 4242');
    await expect(page.getByText('✓ Número completo')).toBeVisible();
    await fillPayment(page);
    await cta(page, /^Pagar/).click();
    await expect(page.getByRole('alertdialog').getByText('¡Pago aprobado!')).toBeVisible();
    await expect(page.getByRole('alertdialog').getByText(/Visa •••• 4242/)).toBeVisible();
    await expect(page.getByRole('heading', { name: '¡Listo! Tu compra está confirmada' })).toBeVisible({ timeout: 8000 });
  });

  test('error de conexión con reintento', async ({ page }) => {
    await setup(page, { cinema: 'perisur', demo: { failNextRequest: true } });
    await page.goto('/horarios');
    await expect(page.getByText('No pudimos cargar los horarios')).toBeVisible();
    await page.getByRole('button', { name: 'Reintentar' }).click();
    await expect(page.locator('article').first()).toBeVisible();
  });

  test('cambiar de cine con compra en curso no borra el carrito (H-03)', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await page.goto('/comprar/funcion?pelicula=mareas');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 1);
    await page.goto('/cartelera');
    await page.getByRole('button', { name: 'Cambiar cine' }).first().click();
    await page.getByPlaceholder('Busca por cine, ciudad o estado').fill('andares');
    await page.getByRole('button', { name: /^Andares/ }).click();
    await expect(page.getByText(/se conserva en el carrito/)).toBeVisible();
    await page.goto('/comprar');
    await expect(page).toHaveURL(/boletos|asientos/);
  });

  test('textos en español natural y sin formatos en inglés', async ({ page }) => {
    await setup(page, { cinema: 'parque-puebla' });
    for (const path of ['/', '/horarios', '/cartelera', '/ayuda', '/promociones']) {
      await page.goto(path);
      await page.waitForTimeout(400);
      const text = await page.locator('body').innerText();
      expect(text).not.toMatch(/Falta\(n\)|Admision General|\b\d{1,2}:\d{2} ?(AM|PM)\b|\b\d+(st|nd|rd|th) (Nov|Dic|Dec)/);
      await noHorizontalScroll(page);
    }
  });

  test('tableta (768, 810 y 1024 px): sin desbordamiento en el sitio ni en la compra', async ({ page }, info) => {
    test.skip(info.project.name !== 'escritorio', 'Se valida con anchos de tableta en un solo proyecto');
    await setup(page, { cinema: 'perisur' });
    for (const width of [768, 810, 1024]) {
      await page.setViewportSize({ width, height: 900 });
      for (const path of ['/', '/cartelera', '/horarios', '/mis-boletos']) {
        await page.goto(path);
        await page.waitForTimeout(300);
        await noHorizontalScroll(page);
      }
      await reachReview(page, 'mareas');
      await noHorizontalScroll(page);
      await cta(page, /Ir a pagar/).click();
      await page.waitForURL(/pago/);
      await noHorizontalScroll(page);
    }
  });

  test('la página sigue bajando después de cerrar ventanas (elegir cine, búsqueda, menú)', async ({ page }) => {
    await setup(page);
    const canScroll = async () => {
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.mouse.wheel(0, 800);
      await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);
      expect(await page.evaluate(() => document.documentElement.style.overflow)).toBe('');
    };
    await page.goto('/');
    await page.getByRole('button', { name: 'Elegir cine' }).filter({ visible: true }).first().click();
    await page.getByPlaceholder('Busca por cine, ciudad o estado').fill('perisur');
    await page.getByRole('button', { name: /^Perisur/ }).click();
    await canScroll();
    await page.getByRole('button', { name: 'Buscar películas o cines' }).click();
    await page.keyboard.press('Escape');
    await canScroll();
    const menu = page.getByRole('button', { name: 'Abrir menú' });
    if (await menu.isVisible()) {
      await menu.click();
      await page.getByRole('dialog').getByRole('link', { name: 'Horarios' }).click();
      await canScroll();
    }
  });
});
