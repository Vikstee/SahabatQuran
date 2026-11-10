import { chromium } from '@playwright/test';
import { writeFile, mkdir } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 430, height: 932 } });
await page.goto(pathToFileURL(path.resolve('Sahabat-Quran/Sahabat-Quran.html')).href);
await page.waitForSelector('#app .phone');
await mkdir('.reference/rendered', { recursive: true });
for (let i = 1; i <= 25; i++) {
  const id = String(i).padStart(2, '0');
  await page.evaluate((id) => {
    location.hash = id;
  }, id);
  await page.waitForTimeout(70);
  const html = await page.locator('#app .content').innerHTML();
  await writeFile(`.reference/rendered/${id}.html`, html);
  if ([4, 6, 7, 12, 13, 14, 16, 19, 23, 25].includes(i)) {
    await page.screenshot({ path: `.reference/rendered/${id}.png` });
  }
}
await browser.close();
console.log('Captured 25 source screens and 10 visual references.');
