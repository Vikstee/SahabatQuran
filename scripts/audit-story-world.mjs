import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000';
const browser = await chromium.launch({ channel: 'msedge' });
const context = await browser.newContext({
  viewport: { width: 430, height: 932 },
  serviceWorkers: 'block',
});
const page = await context.newPage(),
  errors = [],
  checks = [];
page.on('pageerror', (error) => errors.push(error.message));
await mkdir('artifacts/preview/stories', { recursive: true });
try {
  await page.goto(base + '/perjalanan/khatam');
  await page.getByRole('button', { name: 'Mulai perjalanan', exact: true }).click();
  await expect(page.locator('.khatam-world canvas')).toBeVisible();
  // Only this isolated browser context receives fixture progress. The user's storage is untouched.
  await page.evaluate(() => {
    const data = JSON.parse(localStorage.getItem('sq:data:v1:guest'));
    data.khatam.cycles[0].sessions = [
      {
        id: 'visual-audit',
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
  await page.waitForTimeout(800);
  await page
    .locator('.khatam-world')
    .screenshot({ path: 'artifacts/preview/stories/overview.png' });
  for (let n = 1; n <= 30; n++) {
    await page.getByRole('button', { name: `Persinggahan ${n}:`, exact: false }).click();
    const name = await page.locator('.khatam-sirah-card h2').innerText();
    await page.getByRole('button', { name: 'Masuki wilayah', exact: true }).click();
    const host = page.locator('.khatam-world-canvas');
    await expect(host).toHaveAttribute('data-city', String(n));
    await page.waitForTimeout(250);
    await page
      .locator('.khatam-world')
      .screenshot({ path: `artifacts/preview/stories/juz-${String(n).padStart(2, '0')}.png` });
    checks.push({
      juz: n,
      name,
      scene: await host.getAttribute('data-scene'),
      calls: Number(await host.getAttribute('data-draw-calls')),
    });
    if ([4, 12, 30].includes(n)) {
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(axe.violations.map((item) => item.id)).toEqual([]);
    }
    await page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }).click();
  }
  expect(new Set(checks.map((item) => item.scene)).size).toBe(30);
  expect(errors).toEqual([]);
  await writeFile('artifacts/story-world-audit.json', JSON.stringify({ checks, errors }, null, 2));
  console.log(
    JSON.stringify({
      regions: checks.length,
      uniqueScenes: new Set(checks.map((item) => item.scene)).size,
      errors,
    }),
  );
} finally {
  await browser.close();
}
