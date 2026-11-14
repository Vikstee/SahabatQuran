import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
const saved = (page: import('@playwright/test').Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('sq:data:v1:guest') ?? '{}'));

test('manual buttons replace passive tracking, persist, resume and reset the current journey', async ({
  page,
}) => {
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  const menu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await expect(menu).toBeVisible();
  await menu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  await page.getByRole('button', { name: 'Tandai sudah dibaca ayat 1', exact: true }).click();
  await page.getByRole('button', { name: 'Tandai sudah dibaca ayat 3', exact: true }).click();
  await page.locator('#verse-6').scrollIntoViewIfNeeded();
  await page.waitForTimeout(3500);
  expect(
    (await saved(page)).khatam.cycles[0].sessions
      .flatMap((s: { verses: number[] }) => s.verses)
      .sort(),
  ).toEqual([1, 3]);
  await expect(page.locator('[data-reading-current]')).toHaveCount(0);
  await page.reload();
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.tadabbur-fab').click();
  await expect(menu.getByRole('link', { name: 'Lanjutkan bacaan', exact: false })).toBeVisible();
  await menu.getByRole('button', { name: 'Reset bacaan', exact: true }).click();
  await menu.getByRole('button', { name: 'Batal', exact: true }).click();
  expect((await saved(page)).khatam.cycles[0].sessions).not.toEqual([]);
  await menu.getByRole('button', { name: 'Reset bacaan', exact: true }).click();
  await menu.getByRole('button', { name: 'Ya, reset bacaan', exact: true }).click();
  await expect.poll(async () => (await saved(page)).khatam.cycles[0].sessions.length).toBe(0);
  await menu.getByRole('button', { name: 'Tutup pengaturan bacaan' }).click();
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
});

test('optional targets notify completion, preserve gaps and allow reading to continue', async ({
  page,
}) => {
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  const menu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await menu.locator('.reading-target-options summary').click();
  await menu.getByRole('combobox', { name: 'Jenis target', exact: true }).selectOption('verses');
  await menu.getByLabel('Ayat akhir', { exact: true }).fill('3');
  await menu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  const notice = page.locator('.reading-achievement');
  for (const ayah of [1, 3])
    await page
      .getByRole('button', { name: `Tandai sudah dibaca ayat ${ayah}`, exact: true })
      .click();
  await expect(page.getByLabel('Progres target bacaan')).toContainText('2 / 3 ayat');
  await expect(notice).toHaveCount(0);
  await page.getByRole('button', { name: 'Tandai sudah dibaca ayat 2', exact: true }).click();
  await expect(notice).toContainText('Target bacaan tercapai');
  expect((await notice.boundingBox())!.y).toBeLessThan(150);
  await expect(notice.locator('.reading-achievement-check')).toBeVisible();
  await expect.poll(async () => !!(await saved(page)).khatam.readingTarget.announcedAt).toBe(true);
  expect((await saved(page)).khatam.draft.paused).toBe(false);
  await notice.getByRole('button', { name: 'Lanjutkan membaca', exact: true }).click();
  await expect(notice).toHaveCount(0);
  await page.reload();
  await expect(page.getByLabel('Progres target bacaan')).toContainText('3 / 3 ayat');
  await expect(notice).toHaveCount(0);
  for (const ayah of [4, 5, 6, 7])
    await page
      .getByRole('button', { name: `Tandai sudah dibaca ayat ${ayah}`, exact: true })
      .click();
  await expect(notice).toContainText('Surah Al-Fatihah selesai dibaca');
  expect((await saved(page)).khatam.draft.paused).toBe(false);
  await page.reload();
  await expect(notice).toHaveCount(0);
});

test('target settings offer surah and juz counts and explain invalid ranges without starting', async ({
  page,
}) => {
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  const menu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await menu.locator('.reading-target-options summary').click();
  await menu.getByRole('combobox', { name: 'Jenis target', exact: true }).selectOption('surahs');
  await menu.getByRole('combobox', { name: 'Mulai dari surah', exact: true }).selectOption('112');
  await menu.getByLabel('Jumlah surah', { exact: true }).fill('3');
  await menu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  await expect.poll(async () => (await saved(page)).khatam.readingTarget.kind).toBe('surahs');
  await page.locator('.tadabbur-fab').click();
  await expect(menu.getByLabel('Jumlah surah', { exact: true })).toHaveValue('3');
  await menu.getByRole('combobox', { name: 'Jenis target', exact: true }).selectOption('juz');
  await menu.getByRole('combobox', { name: 'Mulai dari juz', exact: true }).selectOption('29');
  await menu.getByLabel('Jumlah juz', { exact: true }).fill('2');
  await menu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  await expect
    .poll(async () => (await saved(page)).khatam.readingTarget.label)
    .toBe('2 juz · Juz 29–30');
  await page.locator('.tadabbur-fab').click();
  await menu.getByRole('combobox', { name: 'Jenis target', exact: true }).selectOption('verses');
  await menu.getByRole('combobox', { name: 'Surah awal', exact: true }).selectOption('2');
  await menu.getByRole('combobox', { name: 'Surah akhir', exact: true }).selectOption('1');
  const before = (await saved(page)).khatam.readingTarget.id;
  await menu.getByRole('button', { name: 'Mulai manual check', exact: true }).click();
  await expect(menu.getByRole('alert')).toContainText('Rentang ayat tidak valid');
  expect((await saved(page)).khatam.readingTarget.id).toBe(before);
  if (test.info().project.name === 'edge') {
    for (const width of [320, 430, 1280]) {
      await page.setViewportSize({ width, height: 932 });
      expect(await menu.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
      await page.screenshot({ path: `artifacts/preview/reading-target-${width}.png` });
    }
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(axe.violations.map((item) => item.id)).toEqual([]);
  }
});

test('voice checks complete Arabic phrases only for visible verses and stops on pause or denied permission', async ({
  page,
}) => {
  await page.addInitScript(() => {
    class FakeRecognition {
      lang = '';
      continuous = false;
      interimResults = false;
      maxAlternatives = 1;
      onstart: (() => void) | null = null;
      onaudiostart: (() => void) | null = null;
      onsoundstart: (() => void) | null = null;
      onend: (() => void) | null = null;
      onspeechstart: (() => void) | null = null;
      onerror: ((e: { error: string }) => void) | null = null;
      onresult: ((e: unknown) => void) | null = null;
      starts = 0;
      results: { 0: { transcript: string }; length: number; isFinal: boolean }[] = [];
      constructor() {
        (window as unknown as { __voice: FakeRecognition }).__voice = this;
      }
      start() {
        this.starts++;
        this.results = [];
        setTimeout(() => this.onstart?.(), 0);
      }
      abort() {
        (window as unknown as { __stopped: boolean }).__stopped = true;
      }
      emit(text: string) {
        this.onspeechstart?.();
        const index = this.results.length;
        this.results.push({ 0: { transcript: text }, length: 1, isFinal: true });
        this.onresult?.({
          resultIndex: index,
          results: this.results,
        });
      }
    }
    (window as unknown as { SpeechRecognition: typeof FakeRecognition }).SpeechRecognition =
      FakeRecognition;
  });
  await page.goto('/quran/1?ayat=1');
  await page.locator('#verse-1 > .arabic').scrollIntoViewIfNeeded();
  await page.locator('.tadabbur-fab').click();
  const menu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await menu.getByRole('radio', { name: /Voice tracker/ }).check();
  await menu.locator('.reading-target-options summary').click();
  await menu.getByRole('combobox', { name: 'Jenis target', exact: true }).selectOption('verses');
  await menu.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Status voice tracker' });
  await expect(panel).toContainText('Mikrofon aktif');
  await page.evaluate(() =>
    (window as unknown as { __voice: { onsoundstart: () => void } }).__voice.onsoundstart(),
  );
  await expect(panel).toHaveAttribute('data-phase', 'hearing');
  await expect(panel).toContainText('Suara masuk');
  await page.locator('#verse-1 > .arabic').scrollIntoViewIfNeeded();
  await page.evaluate(() =>
    (window as unknown as { __voice: { emit: (s: string) => void } }).__voice.emit('بسم الله'),
  );
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(() =>
    (window as unknown as { __voice: { emit: (s: string) => void } }).__voice.emit(
      'الرحمان الرحيم',
    ),
  );
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(panel).toContainText('الرحمان الرحيم');
  await expect(panel).toHaveAttribute('data-phase', 'matched');
  await expect(page.locator('.reading-achievement')).toContainText('Target bacaan tercapai');
  expect((await saved(page)).khatam.draft.paused).toBe(false);
  await page.getByRole('button', { name: 'Tutup notifikasi pencapaian' }).click();
  await page.evaluate(() => {
    const scroller = document.querySelector('.phone .scroll')!;
    const range = document.createRange();
    range.selectNodeContents(document.querySelector('#verse-3 > .arabic')!);
    const bottom = Math.max(...[...range.getClientRects()].map((rect) => rect.bottom));
    const cutoff = document.querySelector('.app-header')!.getBoundingClientRect().bottom + 12;
    scroller.scrollTop += bottom - cutoff - 8;
  });
  await page.waitForTimeout(150);
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(() =>
    (window as unknown as { __voice: { emit: (s: string) => void } }).__voice.emit('الرحمن الرحيم'),
  );
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  if (test.info().project.name === 'edge') {
    for (const width of [320, 430, 1280]) {
      await page.setViewportSize({ width, height: 932 });
      await expect(panel).toBeInViewport({ ratio: 1 });
      expect(
        await page
          .locator('.phone .content')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      await page.screenshot({ path: `artifacts/preview/voice-${width}.png` });
    }
    const axe = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(axe.violations.map((item) => item.id)).toEqual([]);
  }
  await page.evaluate(() =>
    (window as unknown as { __voice: { onend: () => void } }).__voice.onend(),
  );
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { __voice: { starts: number } }).__voice.starts),
    )
    .toBe(2);
  await expect(panel).toContainText('Mikrofon aktif');
  await page.locator('#verse-7 > .arabic').scrollIntoViewIfNeeded();
  await page.evaluate(() =>
    (window as unknown as { __voice: { emit: (s: string) => void } }).__voice.emit(
      'الحمد لله رب العالمين',
    ),
  );
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 2', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(panel).toBeInViewport();
  await panel.getByRole('button', { name: 'Pengaturan bacaan' }).click();
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __stopped: boolean }).__stopped))
    .toBe(true);
  await menu.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  await page.evaluate(() =>
    (
      window as unknown as { __voice: { onerror: ((e: { error: string }) => void) | null } }
    ).__voice.onerror?.({ error: 'not-allowed' }),
  );
  await expect(panel).toHaveAttribute('data-phase', 'error');
  await expect(panel).toContainText('Izin mikrofon ditolak');
  const starts = await page.evaluate(
    () => (window as unknown as { __voice: { starts: number } }).__voice.starts,
  );
  await page.waitForTimeout(700);
  expect(
    await page.evaluate(
      () => (window as unknown as { __voice: { starts: number } }).__voice.starts,
    ),
  ).toBe(starts);
  await panel.getByRole('button', { name: 'Coba lagi voice tracker' }).click();
  await expect(panel).toContainText('Mikrofon aktif');
  await panel.getByRole('button', { name: 'Jeda voice tracker' }).click();
  await expect(panel).toHaveAttribute('data-phase', 'paused');
  await panel.getByRole('button', { name: 'Coba lagi voice tracker' }).click();
  await expect(panel).toContainText('Mikrofon aktif');
  await page.evaluate(() => {
    (window as unknown as { __stopped: boolean }).__stopped = false;
  });
  await panel.getByRole('button', { name: 'Tutup voice tracker', exact: true }).click();
  await expect(panel).toHaveCount(0);
  await expect
    .poll(() => page.evaluate(() => (window as unknown as { __stopped: boolean }).__stopped))
    .toBe(true);
  await expect(page.locator('.tadabbur-fab')).toBeVisible();
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await page.reload();
  await expect(panel).toHaveCount(0);
  await expect.poll(async () => (await saved(page)).khatam.draft.paused).toBe(true);
});

test('a stalled recognizer times out visibly and does not mark any verse read', async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    class SilentRecognition {
      start() {}
      abort() {}
    }
    Object.defineProperty(window, 'SpeechRecognition', {
      value: SilentRecognition,
      configurable: true,
    });
  });
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  const menu = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await menu.getByRole('radio', { name: /Voice tracker/ }).check();
  await menu.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  const panel = page.getByRole('region', { name: 'Status voice tracker' });
  await expect(panel).toHaveAttribute('data-phase', 'starting');
  await page.clock.fastForward(21000);
  await expect(panel).toHaveAttribute('data-phase', 'error');
  await expect(panel).toContainText('Mikrofon belum merespons');
  expect((await saved(page)).khatam.cycles[0].sessions).toEqual([]);
});

test('HTTP LAN addresses explain why voice is unavailable', async ({ page }) => {
  await page.addInitScript(() =>
    Object.defineProperty(window, 'isSecureContext', { value: false, configurable: true }),
  );
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  await expect(page.getByRole('radio', { name: /Voice tracker/ })).toBeDisabled();
  await expect(
    page.getByText('Voice memerlukan HTTPS atau localhost.', { exact: false }),
  ).toBeVisible();
});

test('a browser without speech recognition keeps manual tracking available', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'SpeechRecognition', { value: undefined, configurable: true });
    Object.defineProperty(window, 'webkitSpeechRecognition', {
      value: undefined,
      configurable: true,
    });
  });
  await page.goto('/quran/1');
  await page.locator('.tadabbur-fab').click();
  await expect(page.getByRole('radio', { name: /Voice tracker/ })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Mulai manual check', exact: true })).toBeEnabled();
});
