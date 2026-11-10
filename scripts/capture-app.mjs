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
    ['qibla', '/kiblat'],
    ['quran', '/quran/1'],
    ['audio', '/quran/audio'],
    ['journey', '/perjalanan'],
    ['assistant', '/asisten'],
  ]) {
    await page.goto(`${process.env.APP_BASE_URL ?? 'http://127.0.0.1:3000'}${route}`);
    await page.waitForSelector('h1');
    await page.locator('.module-loading').waitFor({ state: 'hidden' });
    if (route === '/salat')
      await page.locator('.atmosphere-mosque-raster').evaluate((img) => img.decode());
    if (route === '/kiblat') {
      await page.waitForSelector('.qibla-room canvas, .qibla-fallback');
      for (let turn = 0; turn < 4; turn++)
        await page.getByRole('button', { name: 'Putar tampilan ke kiri', exact: true }).click();
      await page.waitForTimeout(900);
      await page.locator('.scroll').evaluate((el) => el.scrollTo(0, 0));
    }
    await page.waitForTimeout(250);
    await page.locator('img').evaluateAll((images) =>
      Promise.all(
        images
          .filter((img) => {
            const box = img.getBoundingClientRect();
            return box.top < innerHeight && box.bottom > 0;
          })
          .map((img) => img.decode().catch(() => {})),
      ),
    );
    await page.screenshot({ path: `artifacts/preview/${name}-${size}.png` });
  }
  await page.close();
}
await browser.close();
console.log('Saved 14 local UI previews.');
