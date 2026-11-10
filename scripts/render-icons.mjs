import { chromium } from '@playwright/test';
import { mkdir, readFile } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'msedge', headless: true });
await mkdir('public/icons', { recursive: true });
const svg = await readFile('public/icon.svg', 'utf8');
for (const size of [180, 192, 512]) {
  const page = await browser.newPage({
    viewport: { width: size, height: size },
    deviceScaleFactor: 1,
  });
  await page.setContent(`<style>*{margin:0}svg{width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({
    path: size === 180 ? 'public/apple-touch-icon.png' : `public/icons/icon-${size}.png`,
    omitBackground: true,
  });
  await page.close();
}
await browser.close();
console.log('Rendered existing book mark at 180, 192, 512 px.');
