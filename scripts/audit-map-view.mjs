import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 430, height: 932 },
  serviceWorkers: 'block',
});
const page = await context.newPage();
const errors = [],
  checks = [];
page.on('pageerror', (error) => errors.push(error.message));
await mkdir('artifacts/preview', { recursive: true });
try {
  await page.goto((process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000') + '/perjalanan/khatam');
  await expect(page.locator('.khatam-world canvas')).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.khatam-world-canvas')).toHaveAttribute('data-view', 'side-overview');
  await page.locator('.khatam-map-shell').scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  await page
    .locator('.khatam-map-shell')
    .screenshot({ path: 'artifacts/preview/map-side-initial.png' });
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    await page.locator('.khatam-map-shell').scrollIntoViewIfNeeded();
    await page.waitForTimeout(500);
    for (const marker of ['.khatam-position-pin', '.khatam-destination-pin']) {
      await expect(page.locator(marker)).toBeInViewport({ ratio: 1 });
    }
    await page
      .locator('.khatam-map-shell')
      .screenshot({ path: `artifacts/preview/map-side-${width}.png` });
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    checks.push({ width, violations: axe.violations.map((item) => item.id) });
    expect(axe.violations.map((item) => item.id)).toEqual([]);
  }
  await page.setViewportSize({ width: 430, height: 932 });
  await page.getByRole('button', { name: 'Mainkan karakter', exact: true }).click();
  await page.waitForTimeout(500);
  await page
    .locator('.khatam-map-shell')
    .screenshot({ path: 'artifacts/preview/map-side-walking.png' });
  await page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }).click();
  // Fixture progress belongs only to this isolated audit browser.
  await page.getByRole('button', { name: 'Mulai perjalanan', exact: true }).click();
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('sq:data:v1:guest'));
    data.khatam.cycles[0].sessions = [
      {
        id: 'destination-audit',
        at: new Date().toISOString(),
        source: 'manual',
        activeSeconds: 0,
        verses: Array.from({ length: 6235 }, (_, i) => i + 1),
      },
    ];
    localStorage.setItem('sq:data:v1:guest', JSON.stringify(data));
  });
  await page.reload();
  await expect(page.locator('.khatam-map-heading')).toContainText('30 / 30');
  await page.getByRole('button', { name: 'Persinggahan 30:', exact: false }).click();
  await page.getByRole('button', { name: 'Masuki wilayah', exact: true }).click();
  await expect(page.locator('.khatam-world-canvas')).toHaveAttribute('data-city', '30');
  await expect(page.locator('.khatam-destination-pin')).toHaveAttribute('data-offscreen', 'false');
  await page
    .locator('.khatam-map-shell')
    .screenshot({ path: 'artifacts/preview/map-side-destination.png' });
  const fullAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  expect(fullAxe.violations.map((item) => item.id)).toEqual([]);
  expect(errors).toEqual([]);
  await writeFile('artifacts/map-view-audit.json', JSON.stringify({ checks, errors }, null, 2));
  console.log(JSON.stringify({ checks, errors }));
} finally {
  await browser.close();
}
