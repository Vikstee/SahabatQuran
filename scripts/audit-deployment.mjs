import { chromium, expect } from '@playwright/test';
import { writeFile } from 'node:fs/promises';

const base = process.env.APP_BASE_URL;
if (!base) throw new Error('Set APP_BASE_URL to the deployment URL.');
const check = expect.configure({ timeout: 20000 });
const browser = await chromium.launch({ channel: 'msedge', headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 430, height: 932 } });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  const report = { checkedAt: new Date().toISOString(), url: base, checks: {} };
  const response = await page.goto(base);
  check(response.status()).toBe(200);
  const card = page.getByRole('link', { name: 'Buka jadwal salat', exact: true });
  await check(card).toBeVisible();
  await check(card.locator('.prayer-widget')).toHaveCSS('border-bottom-width', '0px');
  await check(page.locator('.app-header')).toHaveCSS('border-radius', '999px');
  await check(page.locator('.next-prayer h2')).not.toBeEmpty();
  report.checks.publicHome = true;
  await page
    .locator('img')
    .evaluateAll((images) =>
      Promise.all(
        images
          .filter((img) => img.getBoundingClientRect().top < innerHeight)
          .map((img) => img.decode().catch(() => {})),
      ),
    );
  await page.screenshot({ path: 'artifacts/preview/production-home-mobile.png' });
  await card.click();
  await check(page.locator('.prayer-row')).toHaveCount(7);
  await page.locator('.atmosphere-mosque-raster').evaluate((img) => img.decode());
  await page.locator('.experience-handle').click();
  await check(page.locator('.experience-compact')).toHaveCSS('opacity', '1');
  await check(page.locator('.experience-sheet')).toHaveCSS('border-top-left-radius', '28px');
  report.checks.prayerRowsAndSheet = true;
  await page.clock.setFixedTime(new Date('2026-11-10T18:00:00Z'));
  const imsak = page.locator('.prayer-row[data-prayer="Imsak"]');
  await check(imsak).toHaveClass('prayer-row next');
  const boundary = new Date(await imsak.locator('time').getAttribute('datetime'));
  await page.clock.setFixedTime(new Date(+boundary - 1000));
  await check(imsak).toHaveClass('prayer-row next');
  await page.clock.setFixedTime(boundary);
  await check(imsak).toHaveClass('prayer-row passed');
  await check(page.locator('.prayer-row.next strong')).toHaveText('Subuh');
  report.checks.imsakBoundary = true;
  await page.setViewportSize({ width: 360, height: 800 });
  check(
    await page
      .locator('.experience-sheet-content')
      .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  const header = await page.locator('.app-header').boundingBox();
  const compact = await page.locator('.experience-compact').boundingBox();
  check(compact.y).toBeGreaterThan(header.y + header.height);
  report.checks.narrowPhoneLayout = true;
  await page.screenshot({ path: 'artifacts/preview/production-prayer-mobile.png' });
  await page.goto(base + '/quran/1');
  await check(page.locator('.reader-verse')).toHaveCount(7);
  report.checks.fatihah = true;
  await page.goto(base + '/kiblat');
  await check(page.locator('.qibla-room')).toBeVisible();
  await check
    .poll(
      async () =>
        (await page.locator('.qibla-room canvas').count()) +
        (await page.locator('.qibla-fallback').count()),
    )
    .toBe(1);
  report.checks.qibla = true;
  await page.goto(base + '/akun');
  await check(page.locator('input[type="email"]')).toBeVisible();
  report.checks.authForm = true;
  const manifest = await (await context.request.get(base + '/manifest.webmanifest')).json();
  check(manifest.display).toBe('standalone');
  report.checks.manifest = true;
  check(errors).toEqual([]);
  report.runtimeErrors = errors;
  await writeFile('artifacts/deployment-audit.json', JSON.stringify(report, null, 2) + '\n');
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
