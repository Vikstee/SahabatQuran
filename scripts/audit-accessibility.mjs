import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 430, height: 932 } });
const page = await context.newPage();
const base = process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000';
const report = [];
for (const route of [
  '/',
  '/quran/1',
  '/quran/audio',
  '/salat',
  '/kiblat',
  '/pengaturan',
  '/akun',
  '/game',
  '/asisten',
  '/perjalanan',
  '/perjalanan/keteguhan',
  '/salat/bulanan',
  '/jurnal',
  '/kelompok',
  '/doa',
  '/panduan',
  '/quran/riwayat',
  '/quran/riwayat?tab=hafalan',
  '/quran/112?tajwid=q',
]) {
  await page.goto(base + route);
  await page.locator('.module-loading').waitFor({ state: 'hidden' });
  await page.waitForSelector('h1');
  if (route === '/salat') await page.locator('.reminder-settings summary').click();
  if (route.includes('tajwid=')) {
    await page.waitForSelector('[data-tajwid]');
    await page.locator('.reader-filter-options > summary').click();
    await page.locator('.tajwid-guide-disclosure > summary').click();
    await page.getByRole('button', { name: 'Mad Biru', exact: true }).click();
  }
  const result = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
    .analyze();
  report.push({
    route,
    violations: result.violations.map((v) => ({
      id: v.id,
      nodes: v.nodes.map((n) => ({ target: n.target, summary: n.failureSummary })),
    })),
  });
}
await writeFile('artifacts/accessibility-audit.json', JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
await browser.close();
if (report.some((entry) => entry.violations.length)) process.exitCode = 1;
