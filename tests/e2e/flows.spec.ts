import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('114 surahs, bookmarks, verse notes, and private journal remain connected after reload', async ({
  page,
}) => {
  await page.goto('/quran');
  await expect(page.locator('.surah-item')).toHaveCount(114);
  await page.getByRole('searchbox', { name: 'Cari surah' }).fill('Al-Fatihah');
  await expect(page.locator('.surah-item')).toHaveCount(1);
  await page.locator('.surah-item').click();
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await page.getByRole('button', { name: 'Simpan ayat 2', exact: true }).click();
  await page.locator('#verse-2').getByRole('link', { name: 'Catatan', exact: true }).click();
  await page.getByRole('textbox', { name: 'Judul', exact: true }).fill('Hikmah dari Al-Fatihah');
  await expect(page.getByRole('textbox', { name: 'Judul', exact: true })).toHaveValue(
    'Hikmah dari Al-Fatihah',
  );
  await page
    .getByRole('textbox', { name: 'Catatan pribadi', exact: true })
    .fill('Saya ingin lebih bersyukur dan mengingat petunjuk Allah.');
  await page.getByRole('button', { name: 'Simpan catatan pribadi', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Hikmah dari Al-Fatihah', exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Saya ingin lebih bersyukur dan mengingat petunjuk Allah.', { exact: true }),
  ).toBeVisible();
  await page.goto('/tersimpan');
  await expect(page.getByRole('link', { name: /Al-Fatihah · ayat 2/ })).toBeVisible();
  await page.getByRole('link', { name: /Al-Fatihah · ayat 2/ }).click();
  await expect(page.locator('#verse-2')).toBeInViewport();
});
test('lesson wrong-answer correction, reflection, completion, and journal form one full flow', async ({
  page,
}) => {
  await page.goto('/perjalanan/keteguhan');
  await expect(page.locator('.timeline-row[aria-current="step"] .timeline-number')).toHaveText('1');
  await expect(page.locator('.timeline-row.is-locked')).toHaveCount(3);
  await page.getByRole('link', { name: 'Mulai belajar', exact: true }).click();
  await expect(page.locator('.scripture-feature .arabic')).not.toBeEmpty();
  await page.getByRole('link', { name: /Lanjut ke latihan/ }).click();
  await expect(page.getByRole('button', { name: 'Periksa jawaban', exact: true })).toBeVisible();
  await page.goto('/jurnal');
  await expect(page.locator('.stat').nth(1).locator('strong')).toHaveText('0');
  await page.goto('/perjalanan/keteguhan');
  await expect(page.locator('.timeline-row[aria-current="step"] .timeline-number')).toHaveText('2');
  await page.getByRole('link', { name: 'Lanjutkan belajar', exact: true }).click();
  await page.getByRole('radio').nth(0).check();
  await page.getByRole('button', { name: 'Periksa jawaban', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Belum tepat' })).toContainText(
    'Belum tepat',
  );
  await page.getByRole('radio').nth(1).check();
  await page.getByRole('button', { name: 'Periksa jawaban', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Alhamdulillah, tepat!' })).toBeVisible();
  await page.goto('/perjalanan/keteguhan');
  await expect(page.locator('.timeline-row[aria-current="step"] .timeline-number')).toHaveText('3');
  await page.getByRole('link', { name: 'Lanjutkan belajar', exact: true }).click();
  await page
    .getByRole('textbox', { name: 'Catatan hati', exact: true })
    .fill('Saya bersyukur atas kesempatan belajar dan akan membaca kembali ayat ini.');
  await page.getByRole('button', { name: 'Simpan & selesaikan sesi', exact: true }).click();
  await expect(page.getByRole('heading', { name: /Alhamdulillah/ })).toBeVisible();
  await page.getByRole('link', { name: 'Buka jurnal pribadi', exact: true }).click();
  await expect(
    page.getByText('Saya bersyukur atas kesempatan belajar dan akan membaca kembali ayat ini.', {
      exact: true,
    }),
  ).toBeVisible();
  await page.goto('/perjalanan/keteguhan');
  await expect(page.locator('.timeline-row.is-done')).toHaveCount(4);
  await expect(page.locator('.timeline-row[aria-current="step"]')).toHaveCount(0);
  await page.goto('/perjalanan/kebijaksanaan');
  await expect(page.locator('.timeline-row[aria-current="step"] .timeline-number')).toHaveText('1');
});
test('local group create, invitation lookup, message persistence, and member list', async ({
  page,
}) => {
  await page.goto('/kelompok/buat');
  await page
    .getByRole('textbox', { name: 'Nama kelompok', exact: true })
    .fill('Lingkaran lokal pengujian');
  await page.getByRole('button', { name: 'Buat kelompok', exact: true }).click();
  await expect(page.locator('.invite-code')).toBeVisible();
  const code = await page.locator('.invite-code').innerText();
  await page
    .getByRole('textbox', { name: 'Pesan diskusi', exact: true })
    .fill('Assalamu’alaikum, mari belajar bersama.');
  await page.getByRole('button', { name: 'Kirim pesan', exact: true }).click();
  await expect(
    page.getByText('Assalamu’alaikum, mari belajar bersama.', { exact: true }),
  ).toBeVisible();
  await page.reload();
  await expect(
    page.getByText('Assalamu’alaikum, mari belajar bersama.', { exact: true }),
  ).toBeVisible();
  await page.getByRole('link', { name: 'Lihat anggota', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Anggota kelompok', exact: true })).toBeVisible();
  await page.goto('/kelompok/gabung');
  await page.getByRole('textbox', { name: 'Kode undangan', exact: true }).fill(code);
  await page.getByRole('button', { name: 'Gabung kelompok', exact: true }).click();
  await expect(
    page.getByRole('heading', { name: 'Lingkaran lokal pengujian', exact: true }),
  ).toBeVisible();
});
test('prayer location change, GPS rejection, monthly calculations, and calendar export', async ({
  page,
  context,
}) => {
  await context.clearPermissions();
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'geolocation', {
      value: {
        getCurrentPosition: (_success: unknown, error: (e: unknown) => void) =>
          error({ code: 1, message: 'Denied' }),
      },
      configurable: true,
    });
  });
  await page.goto('/salat');
  await expect(page.locator('.prayer-row')).toHaveCount(7);
  await page.locator('.location-disclosure summary').click();
  await page.getByLabel('Pilih kota', { exact: true }).selectOption('Makassar');
  await expect(page.locator('.location-name')).toHaveText('Makassar');
  await expect(page.locator('.location-zone')).toHaveText('Asia/Makassar');
  await page.getByRole('button', { name: 'Gunakan lokasi saya', exact: true }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Lokasi' })).toContainText('Lokasi');
  const downloadPromise = page.waitForEvent('download');
  await page.locator('.reminder-settings summary').click();
  await page.getByRole('button', { name: 'Simpan ke kalender', exact: true }).click();
  expect((await downloadPromise).suggestedFilename()).toBe('jadwal-salat.ics');
  await page.getByRole('link', { name: 'Lihat jadwal bulanan & imsak', exact: true }).click();
  await expect(page.locator('.monthly-table tbody tr')).toHaveCount(30);
  await page.getByLabel('Bulan', { exact: true }).selectOption('2');
  await page.getByLabel('Tahun', { exact: true }).fill('2028');
  await expect(page.locator('.monthly-table tbody tr')).toHaveCount(29);
});
test('single Quran audio element survives navigation and provides a linked mini player', async ({
  page,
}) => {
  await page.goto('/quran/audio');
  await expect(page.locator('.queue-track')).toHaveCount(114);
  await page.locator('.queue-track').first().click();
  await expect(page.locator('.queue-track[aria-current="true"]')).toHaveCount(1);
  await expect(page.locator('audio')).toHaveCount(1);
  const src = await page.locator('audio').getAttribute('src');
  expect(src).toMatch(/^https:\/\//);
  await page.getByRole('link', { name: 'Buka ayat & makna', exact: true }).click();
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await expect(page.locator('.global-player')).toBeVisible();
  await expect(page.locator('audio')).toHaveAttribute('src', src!);
  await page.locator('#verse-3').getByRole('button', { name: 'Putar ayat 3', exact: true }).click();
  await expect(page.locator('audio')).toHaveCount(1);
  await expect(page.locator('.mini-info strong')).toHaveText('Al-Fatihah · 3');
});
test('doa detail, guides, and educational games have working internal destinations', async ({
  page,
}) => {
  await page.goto('/doa');
  await expect(page.locator('.doa-row').first()).toBeVisible();
  expect(await page.locator('.doa-row').count()).toBeGreaterThan(200);
  await page.locator('.doa-row').first().click();
  await expect(page.locator('.scripture-feature .arabic')).not.toBeEmpty();
  await page.goto('/panduan');
  await page.locator('.guide-card').first().click();
  await expect(page.locator('.guide-paragraph')).toHaveCount(3);
  await page.goto('/game');
  await page.getByRole('button', { name: 'Mulai latihan', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Periksa jawaban', exact: true })).toBeDisabled();
  await page.getByRole('radio').first().check();
  await page.getByRole('button', { name: 'Periksa jawaban', exact: true }).click();
  await expect(page.getByText('Jawaban:', { exact: false })).toBeVisible();
});
test('key screens are accessible and do not overflow at 320, 430, and 1280 pixels', async ({
  page,
}) => {
  test.setTimeout(180000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of [
      '/',
      '/quran',
      '/quran/1',
      '/salat',
      '/kiblat',
      '/perjalanan',
      '/perjalanan/keteguhan',
      '/jurnal',
      '/kelompok',
      '/quran/audio',
      '/game',
      '/asisten',
      '/panduan',
      '/pengaturan',
    ]) {
      await page.goto(route);
      await expect(page.locator('.module-loading:visible')).toHaveCount(0);
      await expect(page.locator('h1')).toBeVisible();
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(overflow, `${route} @ ${width}`).toBe(false);
    }
  }
  await page.setViewportSize({ width: 430, height: 932 });
  for (const route of ['/', '/quran/1', '/salat', '/pengaturan', '/akun']) {
    await page.goto(route);
    await expect(page.locator('.module-loading:visible')).toHaveCount(0);
    const result = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(
      result.violations.map((v) => ({
        id: v.id,
        impact: v.impact,
        nodes: v.nodes.map((n) => n.target),
      })),
    ).toEqual([]);
  }
  expect(errors).toEqual([]);
});
