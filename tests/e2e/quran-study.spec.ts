import { test, expect } from '@playwright/test';
import { cities, prayerSchedule } from '../../src/lib/prayer';
import AxeBuilder from '@axe-core/playwright';

test('catalog keeps compact filters, retained choices and readable surah rows at mobile and desktop widths', async ({
  page,
}) => {
  await page.goto('/quran');
  await expect(page.locator('.surah-item')).toHaveCount(114);
  const toggle = page.getByRole('button', { name: 'Filter dan urutan', exact: true });
  const options = page.locator('#catalog-filter-options');
  await expect(options).toBeHidden();
  await expect(page.locator('.catalog-shortcuts a')).toHaveCount(4);
  await page.getByRole('searchbox', { name: 'Cari surah' }).fill('Al-Fatihah');
  await expect(page.locator('.surah-item')).toHaveCount(1);
  await page.getByRole('searchbox', { name: 'Cari surah' }).clear();
  await toggle.click();
  await page.getByRole('combobox', { name: 'Urutkan surah', exact: true }).selectOption('nama');
  await page.getByRole('combobox', { name: 'Filter hukum tajwid', exact: true }).selectOption('q');
  await toggle.click();
  await expect(options).toBeHidden();
  await toggle.click();
  await expect(page.getByRole('combobox', { name: 'Urutkan surah', exact: true })).toHaveValue(
    'nama',
  );
  await expect(
    page.getByRole('combobox', { name: 'Filter hukum tajwid', exact: true }),
  ).toHaveValue('q');
  await toggle.click();
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    expect(
      await page.locator('.quran-catalog').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    const cover = await page.locator('.quran-catalog-cover').boundingBox();
    const cta = await page.getByRole('link', { name: 'Buka bacaan', exact: true }).boundingBox();
    expect(cta!.y + cta!.height).toBeLessThan(cover!.y + cover!.height - 8);
    if (test.info().project.name === 'edge')
      await page.screenshot({ path: `artifacts/preview/quran-catalog-${width}.png` });
  }
  if (test.info().project.name === 'edge') {
    const audit = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(audit.violations.map((item) => item.id)).toEqual([]);
  }
});

test('reading and memorized verses persist, filter correctly and reopen from history', async ({
  page,
}) => {
  await page.goto('/quran/1');
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await page.locator('.reader-filter-options > summary').click();
  await page.getByRole('combobox', { name: 'Lompat ke ayat', exact: true }).selectOption('2');
  await page.getByRole('button', { name: 'Tandai hafal ayat 2', exact: true }).click();
  await page
    .getByRole('combobox', { name: 'Filter hafalan ayat', exact: true })
    .selectOption('memorized');
  await expect(page.locator('.reader-verse:visible')).toHaveCount(1);
  await expect(page.locator('#verse-2')).toBeVisible();
  await page.getByRole('link', { name: 'Lihat riwayat', exact: true }).click();
  await expect(page.getByRole('link', { name: /Al-Fatihah · ayat 2/ })).toBeVisible();
  await page.reload();
  await page.getByRole('button', { name: 'Hafalan', exact: true }).click();
  const verse = page.getByRole('link', { name: /Al-Fatihah · ayat 2/ });
  await expect(verse).toBeVisible();
  await verse.click();
  await expect(page).toHaveURL(/quran\/1\?ayat=2/);
  await expect(
    page.getByRole('button', { name: 'Hapus hafalan ayat 2', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('tajwid rules filter the catalog and verses with unchanged verse numbers and explicit fallback', async ({
  page,
}) => {
  await page.goto('/quran');
  await page.getByRole('button', { name: 'Filter dan urutan', exact: true }).click();
  const filter = page.getByRole('combobox', { name: 'Filter hukum tajwid', exact: true });
  await expect(filter).toBeEnabled();
  await filter.selectOption('q');
  await page.locator('.surah-item[href="/quran/112?tajwid=q"]').click();
  await page.locator('.reader-filter-options > summary').click();
  await page.locator('.tajwid-guide-disclosure > summary').click();
  await expect(page.getByRole('checkbox', { name: 'Warna tajwid', exact: true })).toBeChecked();
  await expect(page.locator('[data-tajwid="q"]').first()).toBeVisible();
  const legend = page.getByRole('region', { name: 'Panduan warna tajwid', exact: true });
  await expect(legend).toBeVisible();
  await expect(legend.locator('.tajwid-color-key button')).toHaveCount(7);
  await expect(legend.locator('dt')).toHaveText('Qalqalah');
  await expect(legend.locator('dd')).toContainText('Pantulkan');
  const verseCount = await page.locator('.reader-verse:visible').count();
  const idgam = legend.getByRole('button', { name: 'Idgam Hijau', exact: true });
  await idgam.focus();
  await page.keyboard.press('Enter');
  await expect(idgam).toHaveAttribute('aria-pressed', 'true');
  await expect(legend.locator('dt')).toHaveCount(5);
  await expect(legend.locator('dd').first()).toContainText('dengung');
  await expect(page.getByRole('combobox', { name: 'Hukum tajwid ayat', exact: true })).toHaveValue(
    'q',
  );
  await expect(page.locator('.reader-verse:visible')).toHaveCount(verseCount);
  const matchingColors = await page.evaluate(
    () =>
      getComputedStyle(document.querySelector('.tajwid-color-key .tajwid-qalqalah')!).color ===
      getComputedStyle(document.querySelector('[data-tajwid="q"]')!).color,
  );
  expect(matchingColors).toBe(true);
  const visible = page.locator('.reader-verse:visible');
  expect(await visible.count()).toBeGreaterThan(0);
  for (const verse of await visible.all())
    await expect(verse.locator('[data-tajwid="q"]').first()).toBeVisible();
  await page.goto('/quran/1');
  await page.locator('.reader-filter-options > summary').click();
  await page.getByRole('combobox', { name: 'Hukum tajwid ayat', exact: true }).selectOption('q');
  await expect(page.locator('.reader-verse:visible')).toHaveCount(0);
  await expect(page.getByText('Belum ada ayat yang sesuai filter.', { exact: true })).toBeVisible();
  await page.goto('/quran/32?ayat=3');
  await expect(page.locator('#verse-3 [data-tajwid]')).toHaveCount(0);
  await expect(page.locator('#verse-3 .arabic')).not.toContainText('[');
  await expect(
    page.getByText('Anotasi sumber belum valid untuk sebagian ayat surah ini.', { exact: false }),
  ).toBeVisible();
});

test('finished memorization exercises appear in history without marking verses as memorized', async ({
  page,
}) => {
  await page.goto('/game');
  await page.getByRole('button', { name: 'Mulai latihan', exact: true }).click();
  for (let i = 0; i < 6; i++) {
    await page.getByRole('radio').first().check();
    await page.getByRole('button', { name: 'Periksa jawaban', exact: true }).click();
    await page
      .getByRole('button', { name: i === 5 ? 'Lihat hasil' : 'Soal berikutnya', exact: false })
      .click();
  }
  const score = (await page.locator('.game-results > strong').innerText()).replaceAll(' ', '');
  await page.goto('/quran/riwayat?tab=hafalan');
  await expect(page.locator('.practice-record')).toHaveCount(1);
  await expect(page.locator('.practice-record .badge')).toHaveText(`${score} tepat`);
  await expect(page.getByText('0 ayat', { exact: true })).toBeVisible();
  await page.reload();
  await expect(page.locator('.practice-record')).toHaveCount(1);
});

test('recorded azan previews real Subuh audio and rings at prayer time after the early reminder', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.clock.setFixedTime(new Date('2026-11-10T00:00:00Z'));
  await page.addInitScript(() => {
    class NotificationMock {
      static permission = 'denied';
      static async requestPermission() {
        return 'denied';
      }
    }
    Object.defineProperty(window, 'Notification', { value: NotificationMock, configurable: true });
    const Audio =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    const state = window as unknown as { recordingStarts: number[] };
    state.recordingStarts = [];
    if (Audio) {
      const original = Audio.prototype.createBufferSource;
      Audio.prototype.createBufferSource = function () {
        const source = original.call(this),
          start = source.start.bind(source);
        source.start = (...args) => {
          state.recordingStarts.push(source.buffer?.duration ?? 0);
          start(...args);
        };
        return source;
      };
    }
  });
  await page.goto('/salat');
  await page.getByRole('button', { name: 'Atur suara Subuh', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Pengingat Subuh', exact: true });
  await expect(dialog.getByRole('combobox', { name: 'Nada pengingat', exact: true })).toHaveValue(
    'adhan',
  );
  await expect(dialog.getByRole('combobox', { name: 'Lama dering', exact: true })).toHaveValue('0');
  await dialog.getByRole('combobox', { name: 'Lama dering', exact: true }).selectOption('5');
  const supportsAudio = await page.evaluate(
    () =>
      !!(
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext
      ),
  );
  await dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true }).click();
  if (!supportsAudio) {
    await expect(dialog.getByRole('alert')).toContainText('Suara belum dapat diputar');
    return;
  }
  const starts = () =>
    page.evaluate(() => (window as unknown as { recordingStarts: number[] }).recordingStarts);
  await expect.poll(async () => (await starts())[0]).toBeGreaterThan(220);
  await expect(dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true })).toBeVisible({
    timeout: 8000,
  });
  await dialog.getByRole('combobox', { name: 'Lama dering', exact: true }).selectOption('0');
  await dialog.getByRole('button', { name: 'Simpan suara', exact: true }).click();
  await page.getByRole('button', { name: 'Pengingat Subuh', exact: true }).click();
  await page.getByRole('button', { name: 'Aktifkan pengingat', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Matikan pengingat', exact: true })).toBeVisible();
  const fajr = prayerSchedule(cities[0], new Date('2026-11-10T00:00:00Z'))[0].time;
  await page.clock.setFixedTime(new Date(+fajr - 5 * 60000 + 1000));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.prayer-alarm-banner')).toBeVisible();
  expect((await starts()).length).toBe(1);
  await page.getByRole('button', { name: 'Hentikan dering', exact: true }).click();
  await page.clock.setFixedTime(fajr);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect.poll(async () => (await starts()).length).toBe(2);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect((await starts()).length).toBe(2);
  await page.getByRole('button', { name: 'Hentikan dering', exact: true }).click();
  await page.getByRole('button', { name: 'Atur suara Zuhur', exact: true }).click();
  const regular = page.getByRole('dialog', { name: 'Pengingat Zuhur', exact: true });
  await regular.getByRole('button', { name: 'Dengarkan contoh', exact: true }).click();
  await expect.poll(async () => (await starts()).length).toBe(3);
  expect((await starts())[2]).toBeGreaterThan(120);
  expect((await starts())[2]).toBeLessThan(200);
  await regular.getByRole('button', { name: 'Hentikan contoh', exact: true }).click();
});
