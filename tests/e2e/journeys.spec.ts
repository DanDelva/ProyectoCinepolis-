import { expect, test } from '@playwright/test';
import { addTickets, cta, fillPayment, noHorizontalScroll, pickFirstShowtime, reachReview, setup } from './helpers';

test.describe('Recorridos de usuario', () => {
  test('Usuario 1 · compra individual desde la página principal', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await noHorizontalScroll(page);
    // Sin cine: el sitio ayuda a elegir uno en lugar de mostrar un catálogo abrumador.
    await page.getByRole('button', { name: 'Elegir cine' }).filter({ visible: true }).first().click();
    await page.getByPlaceholder('Busca por cine, ciudad o estado').fill('parque puebla');
    await page.getByRole('button', { name: /^Parque Puebla/ }).click();
    await expect(page.getByText('Funciones disponibles en').first()).toBeVisible();
    await page.getByRole('button', { name: /^Comprar boletos para/ }).first().click();
    // La película se conserva: el flujo empieza en "Cine y horario".
    await expect(page).toHaveURL(/\/comprar\/funcion/);
    await pickFirstShowtime(page);
    // Boletos: precios visibles de inmediato y cargo por servicio desde este paso (H-01).
    await expect(page.getByText('Admisión General', { exact: true })).toBeVisible();
    await expect(page.getByText(/Cargo por servicio/).first()).toBeVisible();
    await expect(cta(page, 'Elegir asientos')).toBeDisabled();
    await expect(page.getByText('Agrega al menos 1 boleto para continuar.').filter({ visible: true }).first()).toBeVisible();
    await addTickets(page, 'Admisión General', 1);
    await cta(page, 'Elegir asiento').click();
    await page.getByRole('button', { name: 'Mejor asiento disponible' }).click();
    await cta(page, 'Confirmar asientos').click();
    await cta(page, 'Continuar sin alimentos').click();
    const reviewTotal = (await page.locator('section[aria-label="Desglose del total"] dd').last().textContent())!.trim();
    await cta(page, /Ir a pagar/).click();
    await fillPayment(page);
    await cta(page, /^Pagar/).click();
    await expect(page.getByRole('heading', { name: '¡Listo! Tu compra está confirmada' })).toBeVisible();
    await expect(page).toHaveURL(/\/orden\/CX-/);
    await expect(page.getByText('Compra de demostración')).toBeVisible();
    await expect(page.getByAltText(/Código QR/)).toBeVisible();
    await expect(page.getByText(reviewTotal).first()).toBeVisible();
    await noHorizontalScroll(page);
    // El carrito se vació y la orden quedó en "Mis boletos".
    await page.goto('/mis-boletos');
    await expect(page.getByRole('heading', { name: 'Próximas funciones' })).toBeVisible();
  });

  test('Usuario 2 · pareja con dos asientos contiguos', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await page.goto('/comprar/funcion?pelicula=mareas');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 2);
    await cta(page, 'Elegir 2 asientos').click();
    await page.getByRole('button', { name: 'Mejores asientos juntos' }).click();
    const chosen = await page.locator('[aria-label="Asientos seleccionados"] button[aria-label^="Quitar asiento"]').allTextContents();
    expect(chosen).toHaveLength(2);
    const [a, b] = chosen.map((t) => t.trim());
    expect(a[0]).toBe(b[0]);
    expect(Math.abs(Number(a.slice(1)) - Number(b.slice(1)))).toBe(1);
    await expect(page.getByText('¡Listo! Elegiste 2 asientos.')).toBeVisible();
  });

  test('Usuario 3 · familia con distintos tipos de boleto', async ({ page }) => {
    await setup(page, { cinema: 'parque-puebla' });
    // Película C: no se ofrecen boletos de Niños (prevención de errores).
    await page.goto('/comprar/funcion?pelicula=casa-de-los-ecos');
    await pickFirstShowtime(page);
    await expect(page.getByText(/No disponible: la clasificación C/)).toBeVisible();
    await expect(page.getByRole('button', { name: 'Agregar un boleto Niños' })).toBeDisabled();

    await page.goto('/comprar/funcion?pelicula=patrulla-peluda');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 2);
    await addTickets(page, 'Niños', 2);
    await addTickets(page, 'Tercera edad', 1);
    await expect(page.getByText('5 boletos')).toBeVisible();
    await expect(page.getByText(/5 × \$7\.00/)).toBeVisible();
    await cta(page, 'Elegir 5 asientos').click();
    // Selección manual: cinco asientos disponibles cualesquiera.
    const free = page.locator('[role="gridcell"][aria-pressed="false"]').filter({ hasNotText: '' });
    for (let i = 0; i < 4; i++) await page.locator('[role="gridcell"][aria-label$="disponible"]:not([aria-label*="silla"])').first().click();
    await expect(page.getByText('Falta 1 asiento.')).toBeVisible();
    await page.locator('[role="gridcell"][aria-label$="disponible"]:not([aria-label*="silla"])').first().click();
    void free;
    await expect(page.getByText('¡Listo! Elegiste 5 asientos.')).toBeVisible();
    // Un sexto toque no excede los boletos: se explica qué hacer.
    await page.locator('[role="gridcell"][aria-label$="disponible"]:not([aria-label*="silla"])').first().click();
    await expect(page.getByText(/Ya elegiste tus 5 asientos/)).toBeVisible();
    await cta(page, 'Confirmar asientos').click();
    await page.waitForURL(/alimentos/);
    await page.getByRole('button', { name: 'Agregar un Combo Familiar' }).click();
    await cta(page, /Continuar con alimentos/).click();
    await expect(page.getByText('2 × Niños').filter({ visible: true }).first()).toBeVisible();
    await expect(page.getByText('1 × Combo Familiar').first()).toBeVisible();
  });

  test('Usuario 4 · socio Club Cinépolis aplica Martes 2x1', async ({ page }) => {
    await setup(page, { cinema: 'parque-puebla' });
    await page.goto('/comprar/funcion?pelicula=orbita-cero');
    await pickFirstShowtime(page);
    await addTickets(page, 'Admisión General', 2);
    const before = await page.locator('aside dd').last().textContent().catch(() => null);
    await page.getByRole('button', { name: /Promociones, Cinepass y Folios/ }).click();
    await expect(page.getByText('Requiere cuenta').first()).toBeVisible();
    await page.getByRole('button', { name: 'Iniciar sesión' }).first().click();
    const dlg = page.getByRole('dialog', { name: /Inicia sesión/ });
    await dlg.getByLabel('Correo electrónico').fill('socio@correo.mx');
    await dlg.getByLabel('Contraseña').fill('secreta1');
    await dlg.getByRole('button', { name: 'Iniciar sesión', exact: true }).last().click();
    const martes = page.locator('li', { hasText: 'Martes 2x1' }).first();
    await expect(martes.getByText('Disponible')).toBeVisible();
    await martes.getByRole('button', { name: 'Aplicar' }).click();
    await expect(martes.getByText('Promoción aplicada')).toBeVisible();
    await expect(page.getByText(/1 boleto gratis/).first()).toBeVisible();
    await expect(page.getByText('Martes 2x1').filter({ visible: true }).nth(1)).toBeVisible();
    void before;
  });

  test('Usuario 5 · sin experiencia: el sitio guía cada paso', async ({ page }) => {
    await setup(page);
    await page.goto('/');
    await page.getByRole('button', { name: 'Comprar boletos' }).first().click();
    await expect(page).toHaveURL(/\/comprar\/funcion/);
    await expect(page.getByText('Elige un cine para ver horarios')).toBeVisible();
    await expect(page.getByText('Elige un horario disponible para continuar.').filter({ visible: true }).first()).toBeVisible();
    await page.getByRole('button', { name: 'Elegir cine' }).filter({ visible: true }).first().click();
    await page.getByRole('button', { name: 'Todos', exact: true }).click();
    await page.getByRole('button', { name: /^Andares/ }).click();
    await pickFirstShowtime(page);
    // Saltar pasos no está permitido: se regresa al primer paso incompleto con explicación.
    await page.goto('/comprar/pago');
    await expect(page).toHaveURL(/\/comprar\/boletos/);
    await expect(page.getByText('Primero elige cuántos boletos necesitas.')).toBeVisible();
  });
});

test.describe('Con cuenta o sin cuenta', () => {
  test('invitado: recuerda sus datos, crea cuenta después y recupera su compra', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await reachReview(page, 'mareas');
    await cta(page, /Ir a pagar/).click();
    await expect(page.getByText('Como invitado')).toBeVisible();
    await fillPayment(page);
    await page.getByLabel(/Recordar mi nombre y correo/).check();
    await cta(page, /^Pagar/).click();
    await expect(page.getByRole('heading', { name: '¡Listo! Tu compra está confirmada' })).toBeVisible({ timeout: 8000 });
    const orderId = page.url().split('/orden/')[1];
    // Crear cuenta en un paso con los datos de la compra y sumar sus puntos.
    await page.getByRole('button', { name: 'Crear mi cuenta' }).click();
    await page.getByLabel('Crea una contraseña').fill('secreta1');
    await page.getByLabel('Mes de cumpleaños').selectOption('5');
    await page.getByRole('button', { name: /Crear cuenta y sumar \d+ puntos/ }).click();
    await expect(page.getByText(/Sumaste \d+ puntos Club Cinépolis/)).toBeVisible();
    // Recuperar la compra con número de orden y correo.
    await page.goto('/mis-boletos');
    await page.getByLabel('Número de orden').fill('CX-NOEXISTE');
    await page.getByLabel('Correo', { exact: true }).fill('ana@correo.mx');
    await page.getByRole('button', { name: 'Buscar compra' }).click();
    await expect(page.getByText(/No encontramos una compra/)).toBeVisible();
    await page.getByLabel('Número de orden').fill(orderId.toLowerCase());
    await page.getByRole('button', { name: 'Buscar compra' }).click();
    await expect(page).toHaveURL(new RegExp(orderId));
  });

  test('los datos recordados se llenan solos en la siguiente compra', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await page.addInitScript(() => localStorage.setItem('cx-buyer', JSON.stringify({ state: { saved: { first: 'Luis', last: 'Pérez', email: 'luis@correo.mx' } }, version: 0 })));
    await reachReview(page, 'mareas');
    await cta(page, /Ir a pagar/).click();
    await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Luis');
    await expect(page.getByLabel('Correo electrónico', { exact: true })).toHaveValue('luis@correo.mx');
    await expect(page.getByText('Usamos los datos que guardaste en este dispositivo.')).toBeVisible();
    // El titular de la tarjeta se propone con el nombre del comprador.
    await page.getByLabel('Nombre en la tarjeta').focus();
    await expect(page.getByLabel('Nombre en la tarjeta')).toHaveValue('LUIS PÉREZ');
  });

  test('con cuenta: iniciar sesión en el pago llena los datos y muestra los puntos', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await reachReview(page, 'mareas');
    await cta(page, /Ir a pagar/).click();
    await page.getByRole('button', { name: /Con mi cuenta Club/ }).click();
    const dlg = page.getByRole('dialog', { name: /Inicia sesión/ });
    await dlg.getByLabel('Correo electrónico').fill('ana.lopez@correo.mx');
    await dlg.getByLabel('Contraseña').fill('secreta1');
    await dlg.getByRole('button', { name: 'Iniciar sesión', exact: true }).last().click();
    await expect(page.getByText('Compras como Ana Lopez')).toBeVisible();
    await expect(page.getByText(/Sumarás \d+ puntos/)).toBeVisible();
    await expect(page.getByLabel('Nombre', { exact: true })).toHaveCount(0);
    await page.getByLabel('Número de tarjeta').fill('4242424242424242');
    await page.getByLabel('Nombre en la tarjeta').fill('ANA LOPEZ');
    await page.getByLabel('Vencimiento').fill('1230');
    await page.getByLabel('Código de seguridad', { exact: true }).fill('123');
    await cta(page, /^Pagar/).click();
    await expect(page.getByText(/Sumaste \d+ puntos Club Cinépolis/)).toBeVisible({ timeout: 8000 });
    await expect(page.getByRole('button', { name: 'Crear mi cuenta' })).toHaveCount(0);
  });
});

test.describe('Innovaciones', () => {
  test('«Ahora en tu cine»: compra en un toque con la función ya elegida', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await page.goto('/');
    const first = page.locator('section[aria-labelledby="now-h"] button').first();
    await expect(first).toBeVisible();
    await first.click();
    await expect(page).toHaveURL(/\/comprar\/boletos$/);
    await expect(page.getByRole('heading', { name: '¿Cuántos boletos necesitas?' })).toBeVisible();
  });

  test('vista desde el asiento y horarios desde la página Horarios', async ({ page }) => {
    await setup(page, { cinema: 'perisur' });
    await page.goto('/horarios');
    await page.locator('article ul button[aria-pressed]').first().click();
    await expect(page).toHaveURL(/\/comprar\/boletos$/);
    await page.getByRole('button', { name: 'Agregar un boleto Admisión General' }).click();
    await page.getByRole('button', { name: 'Elegir asiento' }).filter({ visible: true }).last().click();
    await page.getByRole('button', { name: 'Mejor asiento disponible' }).click();
    await expect(page.getByText(/^Vista desde [A-N]\d+$/)).toBeVisible();
  });
});
