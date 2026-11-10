import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('artifacts/preview', { recursive: true });
for (const [size, width, height] of [
  ['mobile', 430, 932],
  ['desktop', 1440, 1000],
]) {
  const page = await browser.newPage({ viewport: { width, height } });
  for (const [name, route] of [
    ['home', '/'],
    ['prayer', '/salat'],
    ['quran', '/quran/1'],
    ['audio', '/quran/audio'],
    ['journey', '/perjalanan'],
    ['assistant', '/asisten'],
  ]) {
    await page.goto(`${process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000'}${route}`);
    await page.waitForSelector('h1');
    await page.locator('.module-loading').waitFor({ state: 'hidden' });
    await page.waitForTimeout(250);
    await page.screenshot({ path: `artifacts/preview/${name}-${size}.png` });
  }
  await page.close();
}
await browser.close();
console.log('Saved 12 local UI previews.');
