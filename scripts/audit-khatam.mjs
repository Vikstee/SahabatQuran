import { chromium, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';

const base = process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 430, height: 932 } });
const page = await context.newPage();
const errors = [],
  checks = [];
page.on('pageerror', (error) => errors.push(error.message));
await mkdir('artifacts/preview', { recursive: true });
try {
  await page.goto(base + '/perjalanan/khatam');
  await page.getByRole('button', { name: 'Mulai perjalanan', exact: true }).click();
  await page.locator('.khatam-world canvas').waitFor();
  await page.getByText('Perjalanan khatam dimulai.', { exact: true }).waitFor({ state: 'hidden' });
  for (const width of [320, 430, 1440]) {
    await page.setViewportSize({ width, height: 932 });
    await page.locator('.phone .scroll').evaluate((el) => {
      el.scrollTop = 0;
    });
    await page.waitForTimeout(600);
    expect(
      await page.locator('.phone .content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    checks.push({
      width,
      view: 'overview',
      violations: axe.violations.map((v) => ({ id: v.id, targets: v.nodes.map((n) => n.target) })),
    });
    await page.screenshot({
      path: `artifacts/preview/khatam-${width === 1440 ? 'desktop' : width === 430 ? 'mobile' : '320'}.png`,
      fullPage: true,
    });
  }
  await page.setViewportSize({ width: 430, height: 932 });
  await page.getByRole('button', { name: 'Mainkan karakter', exact: true }).click();
  await page.locator('.khatam-map-shell').scrollIntoViewIfNeeded();
  await page.waitForTimeout(700);
  await page
    .locator('.khatam-map-shell')
    .screenshot({ path: 'artifacts/preview/khatam-game-mobile.png' });
  const gameAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  checks.push({
    width: 430,
    view: 'game',
    violations: gameAxe.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  });
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await page.goto(base + '/quran/1?ayat=1&bagian=0&khatam=1');
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await page.locator('.tadabbur-fab').click();
  const trackingMenu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  const trackerAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  checks.push({
    width: 430,
    view: 'reading-methods',
    violations: trackerAxe.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  });
  await page.screenshot({ path: 'artifacts/preview/khatam-reading-methods.png' });
  await trackingMenu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  await page.getByRole('button', { name: 'Tandai sudah dibaca ayat 1', exact: true }).click();
  await page.screenshot({ path: 'artifacts/preview/khatam-reading-check.png' });
  await page.goto(base + '/perjalanan/khatam');
  await page.locator('.khatam-world canvas').waitFor();
  await context.setOffline(true);
  await page.goto(base + '/quran/1?ayat=2&bagian=0&khatam=1');
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await page.goto(base + '/perjalanan/khatam');
  await expect(page.locator('.khatam-progress-card')).toContainText('1 dari 6.236 ayat');
  await page.locator('.khatam-world canvas').waitFor();
  await context.setOffline(false);
  // A separate browser fixture is used only to inspect the gated reference media.
  await page.evaluate(() => {
    const key = 'sq:data:v1:guest',
      state = JSON.parse(localStorage.getItem(key));
    const cycle = state.khatam.cycles.find((item) => item.id === state.khatam.activeId);
    cycle.sessions = [
      {
        id: 'visual-audit-fixture',
        at: new Date().toISOString(),
        source: 'manual',
        activeSeconds: 0,
        verses: Array.from({ length: 6236 }, (_, i) => i + 1),
      },
    ];
    cycle.completedAt = new Date().toISOString();
    state.khatam.draft = null;
    localStorage.setItem(key, JSON.stringify(state));
  });
  await page.reload();
  await page.setViewportSize({ width: 1440, height: 1100 });
  await page.getByRole('button', { name: 'Persinggahan 4:', exact: false }).click();
  await page.locator('.khatam-sirah-card .khatam-location-media summary').click();
  await expect
    .poll(() =>
      page
        .locator('.khatam-location-media img')
        .evaluate((img) => img.complete && img.naturalWidth > 0),
    )
    .toBe(true);
  await page
    .locator('.khatam-sirah-card')
    .screenshot({ path: 'artifacts/preview/khatam-uhud-reference.png' });
  const referenceAxe = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  checks.push({
    width: 1440,
    view: 'reference-photo',
    violations: referenceAxe.violations.map((v) => ({
      id: v.id,
      targets: v.nodes.map((n) => n.target),
    })),
  });
  await page.getByRole('button', { name: 'Masuki wilayah', exact: true }).click();
  await page.waitForTimeout(500);
  await page
    .locator('.khatam-map-shell')
    .screenshot({ path: 'artifacts/preview/khatam-uhud-3d.png' });
  const report = {
    checkedAt: new Date().toISOString(),
    checks,
    offlineReaderDeepLink: true,
    offlineJourney: true,
    errors,
  };
  await writeFile('artifacts/khatam-audit.json', JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  expect(errors).toEqual([]);
  expect(checks.flatMap((check) => check.violations)).toEqual([]);
} finally {
  await browser.close();
}
