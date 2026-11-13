import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { chromium } from '@playwright/test';
import { readFile, mkdir, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import DuaScene from '../src/features/discover/dua-scene';
import { duaTheme, type Dua } from '../src/features/discover/dua-themes';

async function render() {
  const directory = 'public/assets/dua-clips';
  await mkdir(directory, { recursive: true });
  const doas: Dua[] = JSON.parse(await readFile('public/data/doas.json', 'utf8'));
  const themes = [...new Set(doas.map(duaTheme))];
  const css = await readFile('src/features/discover/doas.css', 'utf8');
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 880 },
    deviceScaleFactor: 1,
  });
  try {
    for (const theme of themes) {
      const svg = renderToStaticMarkup(
        createElement(DuaScene, { theme, title: theme, animated: true }),
      );
      await page.setContent(
        `<html><head><style>${css}html,body{margin:0;width:1280px;height:880px;overflow:hidden}.dua-art{width:1280px;height:880px}.dua-art *{animation-duration:4s!important;animation-direction:normal!important;animation-iteration-count:infinite!important}</style></head><body>${svg}</body></html>`,
      );
      await page.evaluate(() => {
        for (const animation of document.getAnimations()) animation.pause();
      });
      const encoder = spawn(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-f',
          'image2pipe',
          '-framerate',
          '16',
          '-i',
          'pipe:0',
          '-an',
          '-c:v',
          'libx264',
          '-preset',
          'fast',
          '-crf',
          '24',
          '-pix_fmt',
          'yuv420p',
          '-movflags',
          '+faststart',
          `${directory}/${theme}.mp4`,
        ],
        { windowsHide: true, stdio: ['pipe', 'ignore', 'pipe'] },
      );
      let error = '';
      encoder.stderr.on('data', (chunk) => {
        error += chunk.toString();
      });
      const finished = once(encoder, 'close');
      for (let frame = 0; frame < 64; frame++) {
        await page.evaluate((time) => {
          for (const animation of document.getAnimations()) animation.currentTime = time;
        }, frame * 62.5);
        const png = await page.screenshot({ type: 'png' });
        if (frame === 0) await writeFile(`${directory}/${theme}.png`, png);
        if (!encoder.stdin.write(png)) await once(encoder.stdin, 'drain');
      }
      encoder.stdin.end();
      const [code] = await finished;
      if (code !== 0) throw new Error(`Unable to encode ${theme}: ${error}`);
      console.log(`Rendered ${theme}: 1280x880, 4 seconds`);
    }
    await writeFile(
      `${directory}/manifest.json`,
      JSON.stringify({ width: 1280, height: 880, fps: 16, duration: 4, themes }, null, 2) + '\n',
    );
  } finally {
    await browser.close();
  }
}
render().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
