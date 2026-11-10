import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
const context = await browser.newContext({ viewport: { width: 430, height: 932 } });
const page = await context.newPage();
const report = [];
for (const route of [
  '/',
  '/quran/1',
  '/quran/audio',
  '/salat',
  '/pengaturan',
  '/akun',
  '/game',
  '/asisten',
]) {
  await page.goto('http://127.0.0.1:3000' + route);
  await page.locator('.module-loading').waitFor({ state: 'hidden' });
  await page.waitForSelector('h1');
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
