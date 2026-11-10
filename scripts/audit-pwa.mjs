import { chromium, expect } from '@playwright/test';
import { mkdir, writeFile } from 'node:fs/promises';
const base = process.env.APP_BASE_URL ?? 'http://127.0.0.1:3001';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext(),
  page = await context.newPage();
try {
  await page.goto(base + '/');
  await page.waitForSelector('h1');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  const manifest = await page.evaluate(
    async () => await (await fetch('/manifest.webmanifest')).json(),
  );
  if (manifest.display !== 'standalone' || manifest.icons.length < 2)
    throw new Error('Invalid PWA manifest');
  await page.goto(base + '/quran/1');
  await expect(page.locator('.reader-verse')).toHaveCount(7, { timeout: 20000 });
  await page.locator('.reader-filter-options > summary').click();
  await page.getByRole('checkbox', { name: 'Warna tajwid', exact: true }).check();
  await expect(page.locator('[data-tajwid]').first()).toBeVisible();
  await page.getByRole('button', { name: 'Tandai hafal ayat 1', exact: true }).click();
  await page.goto(base + '/quran/riwayat');
  await page.getByRole('button', { name: 'Hafalan', exact: true }).click();
  await expect(page.getByRole('link', { name: /Al-Fatihah · ayat 1/ })).toBeVisible();
  await page.goto(base + '/salat');
  await expect(page.locator('.prayer-row')).toHaveCount(7);
  await expect
    .poll(() =>
      page
        .locator('.atmosphere-mosque-raster')
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await context.setOffline(true);
  await page.goto(base + '/quran/1');
  await expect(page.locator('.reader-verse')).toHaveCount(7, { timeout: 20000 });
  await expect(page.locator('.connection-banner')).toContainText('offline');
  await expect(page.locator('[data-tajwid]').first()).toBeVisible();
  await page.goto(base + '/quran/riwayat');
  await page.getByRole('button', { name: 'Hafalan', exact: true }).click();
  await expect(page.getByRole('link', { name: /Al-Fatihah · ayat 1/ })).toBeVisible();
  await page.goto(base + '/salat');
  await expect(page.locator('.prayer-row')).toHaveCount(7);
  await expect
    .poll(() =>
      page
        .locator('.atmosphere-mosque-raster')
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  const urls = await page.evaluate(async () => {
    const cache = await caches.open('sahabat-quran-v1');
    return (await cache.keys()).map((r) => new URL(r.url).pathname);
  });
  if (urls.some((url) => url.startsWith('/akun') || url.includes('auth/v1')))
    throw new Error('Private endpoint was cached');
  const report = {
    checkedAt: new Date().toISOString(),
    productionServiceWorker: true,
    manifest: true,
    offlineFatihah: true,
    offlinePrayerCalculation: true,
    offlineMosqueBackground: true,
    offlineTajwid: true,
    offlineMemorizationHistory: true,
    privateEndpointCaching: false,
    cachedPublicResources: urls.length,
  };
  await mkdir('artifacts', { recursive: true });
  await writeFile('artifacts/pwa-audit.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
