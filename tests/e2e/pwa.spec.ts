import { expect, test } from '@playwright/test';
import { setup } from './helpers';

test.describe('PWA', () => {
  test('instalable, con service worker y funcionamiento sin conexión', async ({ page, context, browserName }, info) => {
    test.skip(info.project.name !== 'escritorio' || browserName !== 'chromium', 'Se valida una vez en Chromium');
    await setup(page, { cinema: 'perisur' });
    await page.goto('/');
    const manifest = await (await page.request.get('/manifest.webmanifest')).json();
    expect(manifest).toMatchObject({ short_name: 'Cinépolis', display: 'standalone', lang: 'es-MX', start_url: '/' });
    expect(manifest.icons.some((i: { purpose?: string }) => i.purpose === 'maskable')).toBe(true);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
    const cdp = await context.newCDPSession(page);
    expect((await cdp.send('Page.getInstallabilityErrors')).installabilityErrors).toEqual([]);
    await context.setOffline(true);
    await page.goto('/pelicula/mareas');
    await expect(page.getByRole('heading', { name: 'Mareas', level: 1 })).toBeVisible();
    await page.evaluate(() => window.dispatchEvent(new Event('offline')));
    await expect(page.getByText('Sin conexión.')).toBeVisible();
  });
});
