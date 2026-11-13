import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('brand and arched account forms remain clear at mobile and desktop sizes', async ({
  page,
}) => {
  await page.goto('/');
  await expect(page.locator('.app-header .brand-art')).toHaveCount(1);
  await expect(page.locator('.app-header .brandmark')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  await expect(page.locator('.app-header .brand-symbol')).toHaveCSS(
    'filter',
    'brightness(0) invert(1)',
  );
  for (const width of [320, 430, 1440]) {
    await page.setViewportSize({ width, height: 932 });
    await page.goto('/akun');
    await expect(page.locator('.auth-panel .brand-wordmark')).toBeVisible();
    const email = page.getByRole('textbox', { name: 'Email', exact: true });
    await email.fill('preview@example.test');
    await page.getByLabel('Kata sandi', { exact: true }).fill('previewpassword');
    await page.getByRole('button', { name: 'Tampilkan kata sandi', exact: true }).click();
    await expect(page.getByLabel('Kata sandi', { exact: true })).toHaveAttribute('type', 'text');
    await page.getByRole('button', { name: 'Sembunyikan kata sandi', exact: true }).click();
    await page.screenshot({ path: `artifacts/preview/login-${width}.png` });
    await page.getByRole('button', { name: 'Daftar', exact: true }).click();
    await expect(page.getByRole('textbox', { name: 'Nama panggilan', exact: true })).toBeVisible();
    expect(
      await page.locator('.auth-layout').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    const a11y = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(a11y.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
      [],
    );
    await page.screenshot({ path: `artifacts/preview/register-${width}.png` });
    await page.getByRole('button', { name: 'Lupa kata sandi?', exact: true }).click();
    await expect(page.getByLabel('Kata sandi', { exact: true })).toHaveCount(0);
    await expect(email).toHaveValue('preview@example.test');
  }
  const manifest = await (await page.request.get('/manifest.webmanifest')).json();
  expect(manifest.icons.every((icon: { src: string }) => icon.src.includes('brand-'))).toBe(true);
});

test('prayers use themed autoplaying cartoon videos, pause on request, and retain exact reading text', async ({
  page,
}) => {
  await page.goto('/doa');
  await expect(page.locator('.dua-card')).toHaveCount(227);
  await page.getByRole('searchbox', { name: 'Cari doa' }).fill('susu');
  await expect(page.locator('.dua-card')).toHaveCount(1);
  await page.locator('.dua-card').click();
  const clip = page.locator('.dua-clip');
  await expect(clip).toHaveAttribute('src', '/assets/dua-clips-action/milk.mp4');
  await expect
    .poll(() => clip.evaluate((node: HTMLVideoElement) => !node.paused && node.currentTime > 0))
    .toBe(true);
  expect(
    await clip.evaluate(
      (node: HTMLVideoElement) =>
        node.muted &&
        node.loop &&
        node.videoWidth > 0 &&
        Math.abs(node.videoWidth / node.videoHeight - 1280 / 880) < 0.02,
    ),
  ).toBe(true);
  await expect(clip).toHaveAttribute('playsinline', '');
  await expect(page.locator('.dua-motion-toggle')).toHaveCount(0);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => clip.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  for (const width of [320, 430, 1440]) {
    await page.setViewportSize({ width, height: 932 });
    await page.goto('/doa/1');
    await expect(clip).toHaveAttribute('src', '/assets/dua-clips-action/sleep.mp4');
    await expect
      .poll(() => clip.evaluate((node: HTMLVideoElement) => !node.paused && node.currentTime > 0))
      .toBe(true);
    expect(
      await page.locator('.dua-detail').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    const scene = await page.locator('.dua-scene').boundingBox();
    const reading = await page.locator('.dua-reading').boundingBox();
    expect(reading!.y).toBeGreaterThanOrEqual(scene!.y + scene!.height);
    await page.getByRole('checkbox', { name: 'Latin', exact: true }).uncheck();
    await expect(page.locator('.verse-latin')).toHaveCount(0);
    const a11y = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(a11y.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
      [],
    );
    await page.screenshot({ path: `artifacts/preview/dua-sleep-${width}.png` });
  }
  await page.setViewportSize({ width: 430, height: 550 });
  await page.goto('/doa/1');
  await expect.poll(() => clip.evaluate((node: HTMLVideoElement) => !node.paused)).toBe(true);
  await page.locator('.dua-pagination').scrollIntoViewIfNeeded();
  await expect.poll(() => clip.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
  await page.locator('.dua-media').scrollIntoViewIfNeeded();
  await expect.poll(() => clip.evaluate((node: HTMLVideoElement) => !node.paused)).toBe(true);
  await page.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => clip.evaluate((node: HTMLVideoElement) => node.paused)).toBe(true);
  await page.evaluate(() => {
    delete (document as unknown as { hidden?: boolean }).hidden;
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await expect.poll(() => clip.evaluate((node: HTMLVideoElement) => !node.paused)).toBe(true);
  await page.goto('/doa/204');
  const source = await (await page.request.get('/data/doas.json')).json();
  await expect(page.locator('.dua-reading > .arabic')).toHaveText(
    source.find((d: { id: number }) => d.id === 204).ar,
  );
  for (let i = 0; i < 3; i++)
    await page.getByRole('button', { name: 'Tambah hitungan dzikir', exact: true }).click();
  await expect(page.locator('.dua-count-number')).toHaveText('3');
  await page.getByRole('button', { name: 'Reset', exact: true }).click();
  await expect(page.locator('.dua-count-number')).toHaveText('0');
});
