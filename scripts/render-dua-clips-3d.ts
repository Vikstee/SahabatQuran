import { build } from 'esbuild';
import { chromium } from '@playwright/test';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { duaTheme, type Dua } from '../src/features/discover/dua-themes';

async function render() {
  const directory = 'public/assets/dua-clips-action';
  await mkdir(directory, { recursive: true });
  const doas: Dua[] = JSON.parse(await readFile('public/data/doas.json', 'utf8'));
  const themes = [...new Set(doas.map(duaTheme))];
  const preview = process.argv.includes('--preview');
  const posters = process.argv.includes('--posters');
  const selected = process.argv.slice(2).filter((value) => !value.startsWith('--'));
  if (selected.some((theme) => !themes.includes(theme as (typeof themes)[number])))
    throw new Error('Unknown theme');
  const bundle = await build({
    entryPoints: ['scripts/dua-scene-3d.mjs'],
    bundle: true,
    write: false,
    format: 'iife',
  });
  const browser = await chromium.launch({ channel: 'msedge' });
  const page = await browser.newPage({
    viewport: { width: 1280, height: 880 },
    deviceScaleFactor: 1,
  });
  page.on('pageerror', (error) => {
    throw error;
  });
  try {
    await page.setContent('<html><body style="margin:0;overflow:hidden"></body></html>');
    await page.addScriptTag({ content: bundle.outputFiles[0].text });
    for (const theme of selected.length ? selected : themes) {
      await page.evaluate(
        (name) =>
          (window as unknown as { duaStudio: { create(name: string): void } }).duaStudio.create(
            name,
          ),
        theme,
      );
      if (posters) {
        await page.evaluate(() =>
          (window as unknown as { duaStudio: { frame(time: number): void } }).duaStudio.frame(1),
        );
        await page.screenshot({ path: `${directory}/${theme}.png` });
        console.log(`Poster ${theme}`);
        continue;
      }
      if (preview) {
        await mkdir('artifacts/preview/dua-actions', { recursive: true });
        for (const time of [0.5, 1.8, 2.8, 3.8, 4.8, 6.5]) {
          await page.evaluate(
            (time) =>
              (window as unknown as { duaStudio: { frame(time: number): void } }).duaStudio.frame(
                time,
              ),
            time,
          );
          await page.screenshot({ path: `artifacts/preview/dua-actions/${theme}-${time}.png` });
        }
        console.log(`Previewed ${theme}`);
        continue;
      }
      const encoder = spawn(
        'ffmpeg',
        [
          '-y',
          '-loglevel',
          'error',
          '-f',
          'image2pipe',
          '-framerate',
          '24',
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
      for (let frame = 0; frame < 192; frame++) {
        await page.evaluate(
          (time) =>
            (window as unknown as { duaStudio: { frame(time: number): void } }).duaStudio.frame(
              time,
            ),
          frame / 24,
        );
        const png = await page.screenshot({ type: 'png' });
        if (frame === 24) await writeFile(`${directory}/${theme}.png`, png);
        if (!encoder.stdin.write(png)) await once(encoder.stdin, 'drain');
      }
      encoder.stdin.end();
      const [code] = await finished;
      if (code !== 0) throw new Error(`Unable to encode ${theme}: ${error}`);
      console.log(`Rendered 2.5D ${theme}: 1280x880, 8 seconds, 24 fps`);
    }
    if (!selected.length && !preview && !posters)
      await writeFile(
        `${directory}/manifest.json`,
        JSON.stringify(
          { style: '2.5d', width: 1280, height: 880, fps: 24, duration: 8, themes },
          null,
          2,
        ) + '\n',
      );
  } finally {
    await browser.close();
  }
}
render().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
