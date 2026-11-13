import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('tajwid keeps seven recognizable families with readable saturated colors', async ({
  page,
}) => {
  await page.goto('/quran/1');
  await page.locator('.reader-filter-options > summary').click();
  await page.getByRole('checkbox', { name: 'Warna tajwid', exact: true }).check();
  await page.locator('.tajwid-guide-disclosure > summary').click();
  const contrast = await page.locator('.tajwid-color-key button').evaluateAll((buttons) => {
    const luminance = (rgb: number[]) =>
      rgb
        .map((value) => value / 255)
        .map((value) => (value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4))
        .reduce((sum, value, i) => sum + value * [0.2126, 0.7152, 0.0722][i], 0);
    return buttons.map((button) => {
      const color = getComputedStyle(button).color.match(/\d+/g)!.map(Number);
      const dark = luminance(color);
      return {
        label: button.textContent,
        ratio: (luminance([246, 248, 246]) + 0.05) / (dark + 0.05),
      };
    });
  });
  expect(contrast).toHaveLength(7);
  for (const color of contrast) expect(color.ratio, color.label!).toBeGreaterThanOrEqual(4.5);
  await page.screenshot({ path: 'artifacts/preview/tajwid-strong.png' });
});

test('map pins open only on tap and playing always enters fullscreen', async ({ page }) => {
  await page.goto('/perjalanan/khatam');
  const location = page.getByRole('button', { name: 'Lokasi saya: Juz 1', exact: true });
  const goal = page.getByRole('button', { name: 'Tujuan akhir: Ka’bah', exact: true });
  await expect(location).toBeVisible();
  await expect(page.getByRole('group', { name: 'Kontrol jalan karakter' })).toHaveCount(0);
  await expect(page.locator('.khatam-play-fullscreen')).toHaveCount(0);
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  await location.hover();
  await expect(location).toHaveAttribute('aria-expanded', 'false');
  await location.click();
  await expect(page.getByRole('tooltip')).toContainText('Lokasi saya');
  await goal.click();
  await expect(location).toHaveAttribute('aria-expanded', 'false');
  await expect(page.getByRole('tooltip')).toContainText('Ka’bah');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    await goal.click();
    const shell = (await page.locator('.khatam-map-shell').boundingBox())!;
    const popup = (await page.getByRole('tooltip').boundingBox())!;
    expect(popup.x).toBeGreaterThanOrEqual(shell.x);
    expect(popup.x + popup.width).toBeLessThanOrEqual(shell.x + shell.width);
    await page.screenshot({ path: `artifacts/preview/map-tap-${width}.png` });
    await goal.click();
  }
  await page.getByRole('button', { name: 'Mainkan karakter', exact: true }).click();
  const full = page.getByRole('dialog', { name: 'Jelajah khatam layar penuh', exact: true });
  await expect(full).toBeVisible();
  await expect(location).toHaveCount(0);
  await expect(page.getByRole('group', { name: 'Kontrol jalan karakter' })).toBeVisible();
  await page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }).click();
  await expect(full).toHaveCount(0);
  await expect(location).toBeVisible();
  await expect(page.getByRole('group', { name: 'Kontrol jalan karakter' })).toHaveCount(0);
});

test('completed last ayah resumes at the following surah throughout the app', async ({ page }) => {
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  const menu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await menu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  await page.getByRole('button', { name: 'Tandai sudah dibaca ayat 7', exact: true }).click();
  await page.locator('.tadabbur-fab').click();
  await expect(menu.locator('.reading-resume-link')).toHaveAttribute(
    'href',
    '/quran/2?ayat=1&khatam=1',
  );
  await page.goto('/');
  await expect(page.locator('.khatam-reader-link')).toHaveAttribute(
    'href',
    '/quran/2?ayat=1&khatam=1',
  );
  await expect(page.locator('.khatam-reader-link')).toContainText('Al-Baqarah');
  await page.goto('/quran');
  await expect(page.locator('.quran-cover .hero-pill')).toHaveAttribute('href', '/quran/2?ayat=1');
  await page.goto('/perjalanan/khatam');
  await expect(
    page.getByRole('link', { name: 'Lanjutkan sesi baca', exact: false }),
  ).toHaveAttribute('href', '/quran/2?ayat=1&bagian=0&khatam=1');
});

test('AI chat and quiz stay responsive and accessible with complete decorative assets', async ({
  page,
}) => {
  await page.route('**/api/search', (route) =>
    route.fulfill({
      json: {
        mode: 'semantic',
        results: [
          {
            surah: 1,
            ayah: 1,
            name: 'Al-Fatihah',
            arabic: 'بسم الله الرحمن الرحيم',
            translation: 'Dengan nama Allah Yang Maha Pengasih lagi Maha Penyayang.',
          },
        ],
      },
    }),
  );
  for (const route of ['/asisten', '/game']) {
    await page.goto(route);
    for (const width of [320, 430, 1280]) {
      await page.setViewportSize({ width, height: 932 });
      expect(
        await page
          .locator('.phone .content')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await expect
        .poll(() =>
          page
            .locator('img.icon-25d')
            .first()
            .evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0),
        )
        .toBe(true);
      const a11y = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(
        a11y.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) })),
      ).toEqual([]);
      await page.screenshot({ path: `artifacts/preview/${route.slice(1)}-${width}.png` });
    }
  }
  await page.goto('/asisten');
  const query = page.getByRole('textbox', { name: 'Pertanyaan atau tema ayat' });
  await query.fill('Ayat tentang syukur');
  await query.press('Enter');
  await expect(page.locator('.assistant-question')).toHaveText('Ayat tentang syukur');
  await expect(page.getByRole('link', { name: 'Baca ayat & tafsir lengkap' })).toHaveAttribute(
    'href',
    '/quran/1?ayat=1',
  );
  await expect(query).toHaveValue('');
  await page.getByRole('button', { name: 'Percakapan baru' }).click();
  await expect(page.locator('.assistant-question')).toHaveCount(0);
  await page.goto('/game');
  await page.getByRole('button', { name: 'Mulai latihan', exact: true }).click();
  await expect(page.locator('.quiz-tile')).toHaveCount(4);
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Periksa jawaban', exact: true }).click();
  await expect(page.locator('.answer-correct')).toHaveCount(1);
  await expect(page.locator('.quiz-feedback')).toBeVisible();
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    await expect(page.locator('.quiz-page.is-playing')).toHaveCSS(
      'background-color',
      'rgba(0, 0, 0, 0)',
    );
    expect(
      await page.locator('.quiz-options').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    const a11y = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(a11y.violations.map((v) => ({ id: v.id, nodes: v.nodes.map((n) => n.target) }))).toEqual(
      [],
    );
    await page.screenshot({ path: `artifacts/preview/quiz-round-${width}.png` });
  }
});

test('future dates do not preselect Imsak, and Friday uses Salat Jumat', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T03:00:00Z'));
  await page.goto('/salat');
  for (let day = 0; day < 3; day++)
    await page.getByRole('button', { name: 'Hari berikutnya', exact: true }).click();
  await expect(page.locator('.prayer-row.next')).toHaveCount(0);
  await expect(page.locator('.prayer-row[data-prayer="Zuhur"] strong')).toHaveText('Salat Jumat');
  await page.getByRole('button', { name: 'Hari berikutnya', exact: true }).click();
  await expect(page.locator('.prayer-row[data-prayer="Zuhur"] strong')).toHaveText('Zuhur');
  await page.clock.setFixedTime(new Date('2026-11-13T03:00:00Z'));
  await page.getByRole('button', { name: 'Kembali ke hari ini', exact: true }).click();
  await expect(page.locator('.prayer-row.next strong')).toHaveText('Salat Jumat');
  await expect(page.locator('.next-prayer h2')).toHaveText('Jumat');
});
