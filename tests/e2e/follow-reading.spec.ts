import { test, expect, type Page } from '@playwright/test';

test('both home rails wrap in either direction while only journeys drift automatically', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const journeys = page.getByRole('region', { name: 'Perjalanan pilihan', exact: true });
  await journeys.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const start = await journeys.evaluate((el) => el.scrollLeft);
  await expect.poll(() => journeys.evaluate((el) => el.scrollLeft)).toBeGreaterThan(start + 10);
  await page.getByRole('button', { name: 'Jeda pergeseran otomatis' }).click();
  const paused = await journeys.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(400);
  expect(await journeys.evaluate((el) => el.scrollLeft)).toBeCloseTo(paused, 0);
  const videos = page.getByRole('region', { name: 'Video kajian pilihan' });
  for (const rail of [journeys, videos]) {
    await rail.scrollIntoViewIfNeeded();
    const cycle = await rail
      .locator('.loop-cycle')
      .first()
      .evaluate((el) => el.getBoundingClientRect().width);
    await rail.evaluate((el) => {
      el.scrollLeft = 5;
    });
    await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(cycle - 2);
    await rail.evaluate((el, cycle) => {
      el.scrollLeft = 2 * cycle + 5;
    }, cycle);
    await expect.poll(() => rail.evaluate((el) => el.scrollLeft)).toBeLessThan(2 * cycle);
  }
  const videoStart = await videos.evaluate((el) => el.scrollLeft);
  await page.waitForTimeout(500);
  expect(await videos.evaluate((el) => el.scrollLeft)).toBeCloseTo(videoStart, 0);
  expect(await videos.evaluate((el) => getComputedStyle(el).scrollbarWidth)).toBe('none');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await journeys.scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: 'Lanjutkan pergeseran otomatis' })).toBeHidden();
});

async function fakeSpeech(page: Page) {
  await page.addInitScript(() => {
    class Speech {
      onstart: (() => void) | null = null;
      onresult: ((value: unknown) => void) | null = null;
      results: { 0: { transcript: string }; length: number; isFinal: boolean }[] = [];
      constructor() {
        (window as Window & { speechTest?: Speech }).speechTest = this;
      }
      start() {
        this.results = [];
        queueMicrotask(() => this.onstart?.());
      }
      abort() {}
      emit(text: string, final = true) {
        this.emitResults([{ text, final }]);
      }
      emitResults(entries: { text: string; final: boolean }[]) {
        let index = this.results.length;
        if (index && !this.results[index - 1].isFinal) index--;
        this.results.splice(
          index,
          this.results.length - index,
          ...entries.map(({ text, final }) => ({
            0: { transcript: text },
            length: 1,
            isFinal: final,
          })),
        );
        this.onresult?.({
          resultIndex: index,
          results: this.results,
        });
      }
    }
    (window as unknown as { SpeechRecognition: typeof Speech }).SpeechRecognition = Speech;
  });
}
const say = (page: Page, text: string) =>
  page.evaluate(
    (text) =>
      (window as Window & { speechTest?: { emit: (text: string) => void } }).speechTest!.emit(text),
    text,
  );
const hypothesis = (page: Page, text: string) =>
  page.evaluate(
    (text) =>
      (
        window as Window & { speechTest?: { emit: (text: string, final: boolean) => void } }
      ).speechTest!.emit(text, false),
    text,
  );

test('voice and manual checks during voice reading advance from the completed verse rather than earlier gaps', async ({
  page,
}) => {
  await fakeSpeech(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/1?ayat=4', { waitUntil: 'domcontentloaded' });
  await page.locator('.tadabbur-fab').click();
  const dialog = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await dialog.getByRole('radio', { name: /Voice tracker/ }).check();
  await dialog.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Status voice tracker' })).toContainText(
    'Mikrofon aktif',
  );
  await page.locator('#verse-4 > .arabic').scrollIntoViewIfNeeded();
  await say(page, 'مالك يوم');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 4', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.evaluate(() => {
    const speech = (
      window as Window & { speechTest?: { emit: (text: string, final: boolean) => void } }
    ).speechTest!;
    speech.emit('مالك يوم', false);
    speech.emit('مالك يوم', false);
  });
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 4', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await say(page, 'مالك يوم الدين');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 4', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() =>
      page
        .locator('#verse-5')
        .evaluate((el) =>
          Math.abs(
            el.getBoundingClientRect().top -
              document.querySelector('.app-header')!.getBoundingClientRect().bottom -
              18,
          ),
        ),
    )
    .toBeLessThan(3);
  await say(page, 'إياك نعبد وإياك نستعين');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 5', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() =>
      page
        .locator('#verse-6')
        .evaluate((el) =>
          Math.abs(
            el.getBoundingClientRect().top -
              document.querySelector('.app-header')!.getBoundingClientRect().bottom -
              18,
          ),
        ),
    )
    .toBeLessThan(3);
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Tandai sudah dibaca ayat 6', exact: true }).click();
  await expect(page.locator('#verse-7')).toBeInViewport();
});

test('Latin letter names and complete interim ayahs are checked immediately before continuous speech becomes final', async ({
  page,
}) => {
  await fakeSpeech(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/2?ayat=1');
  await page.locator('.tadabbur-fab').click();
  const dialog = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await dialog.getByRole('radio', { name: /Voice tracker/ }).check();
  await dialog.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Status voice tracker' })).toContainText(
    'Mikrofon aktif',
  );
  await page.locator('#verse-1 > .arabic').scrollIntoViewIfNeeded();
  await hypothesis(page, 'الف لام');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await hypothesis(page, 'الف لام ميم ذلك الكتاب');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#verse-2 > .arabic')).toBeInViewport();
  await hypothesis(page, 'الف لام ميم ذلك الكتاب لا ريب فيه هدى للمتقين');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 2', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await say(page, 'الف لام ميم ذلك الكتاب لا ريب فيه هدى للمتقين');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
});

test('repeated interim snapshots do not reuse a completed ayah for another matching ayah', async ({
  page,
}) => {
  await fakeSpeech(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/1?ayat=1');
  await page.locator('.tadabbur-fab').click();
  const dialog = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await dialog.getByRole('radio', { name: /Voice tracker/ }).check();
  await dialog.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Status voice tracker' })).toContainText(
    'Mikrofon aktif',
  );
  await page.locator('#verse-1 > .arabic').scrollIntoViewIfNeeded();
  await hypothesis(page, 'بسم الله الرحمن الرحيم');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await hypothesis(page, 'بسم الله الرحمن الرحيم الحمد لله رب العالمين');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 2', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#verse-3 > .arabic')).toBeInViewport();
  await hypothesis(page, 'بسم الله الرحمن الرحيم الحمد لله رب العالمين');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await hypothesis(page, 'بسم الله الرحمن الرحيم الحمد لله رب العالمين الرحمن الرحيم');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('a finalized phrase and a changing interim phrase continue across ayah boundaries', async ({
  page,
}) => {
  await fakeSpeech(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/1?ayat=1');
  await page.locator('.tadabbur-fab').click();
  const dialog = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await dialog.getByRole('radio', { name: /Voice tracker/ }).check();
  await dialog.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Status voice tracker' })).toContainText(
    'Mikrofon aktif',
  );
  await page.locator('#verse-1 > .arabic').scrollIntoViewIfNeeded();
  await say(page, 'بسم الله');
  await hypothesis(page, 'الرحمن الرحيم الحمد لله');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 1', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  const mixed = (entries: { text: string; final: boolean }[]) =>
    page.evaluate(
      (entries) =>
        (
          window as Window & {
            speechTest?: { emitResults: (entries: { text: string; final: boolean }[]) => void };
          }
        ).speechTest!.emitResults(entries),
      entries,
    );
  await mixed([
    { text: 'الرحمن الرحيم', final: true },
    { text: 'الحمد لله رب العالمين', final: false },
  ]);
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 2', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('#verse-3 > .arabic')).toBeInViewport();
  await mixed([
    { text: 'الحمد لله رب العالمين', final: true },
    { text: 'الرحمن الرحيم', final: false },
  ]);
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 3', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await say(page, 'الرحمن الرحيم');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 4', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
});

function silentAudio() {
  const size = 8000 * 2 * 60,
    buffer = Buffer.alloc(44 + size);
  buffer.write('RIFF');
  buffer.writeUInt32LE(36 + size, 4);
  buffer.write('WAVEfmt ', 8);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(8000, 24);
  buffer.writeUInt32LE(16000, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(size, 40);
  return buffer;
}

test('fast speech spanning multiple ayahs continues after auto-scroll and a manual jump follows the selected ayah', async ({
  page,
}) => {
  await fakeSpeech(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/1?ayat=1');
  await page.locator('.tadabbur-fab').click();
  const dialog = page.getByRole('dialog', { name: 'Mulai bacaan', exact: true });
  await dialog.getByRole('radio', { name: /Voice tracker/ }).check();
  await dialog.getByRole('button', { name: 'Mulai voice tracker', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Status voice tracker' })).toContainText(
    'Mikrofon aktif',
  );
  await page.locator('#verse-1 > .arabic').scrollIntoViewIfNeeded();
  await say(page, 'بسمالله الرحمنالرحيم الحمدلله ربالعالمين الرحمن الرحيم');
  for (const ayah of [1, 2, 3])
    await expect(
      page.getByRole('button', { name: `Batalkan tanda sudah dibaca ayat ${ayah}`, exact: true }),
    ).toHaveAttribute('aria-pressed', 'true');
  await page.locator('.reader-filter-options > summary').click();
  await page.getByRole('combobox', { name: 'Lompat ke ayat', exact: true }).selectOption('6');
  await expect(page.locator('#verse-6 > .arabic')).toBeInViewport();
  await say(page, 'اهدناالصراط المستقيم');
  await expect(
    page.getByRole('button', { name: 'Batalkan tanda sudah dibaca ayat 6', exact: true }),
  ).toHaveAttribute('aria-pressed', 'true');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 4', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
  await expect(
    page.getByRole('button', { name: 'Tandai sudah dibaca ayat 5', exact: true }),
  ).toHaveAttribute('aria-pressed', 'false');
});
async function mockAudio(page: Page) {
  const wav = silentAudio();
  await page.route('**/*.mp3', (route) => {
    const match = /bytes=(\d+)-(\d*)/.exec(route.request().headers().range ?? '');
    if (!match)
      return route.fulfill({
        contentType: 'audio/wav',
        body: wav,
        headers: { 'accept-ranges': 'bytes' },
      });
    const start = Number(match[1]),
      end = match[2] ? Math.min(Number(match[2]), wav.length - 1) : wav.length - 1;
    return route.fulfill({
      status: 206,
      contentType: 'audio/wav',
      body: wav.subarray(start, end + 1),
      headers: { 'accept-ranges': 'bytes', 'content-range': `bytes ${start}-${end}/${wav.length}` },
    });
  });
}

test('murottal seeks follow actual verse and word timestamps and per-verse clips advance correctly', async ({
  page,
}) => {
  const counts = [4, 4, 2, 3, 4, 3, 9];
  const timing = {
    surah: 1,
    url: 'https://download.quranicaudio.com/qdc/mishari_al_afasy/murattal/1.mp3',
    verses: counts.map((count, index) => ({
      ayah: index + 1,
      from: index * 6000,
      to: (index + 1) * 6000,
      words: Array.from({ length: count }, (_, word) => [
        word + 1,
        index * 6000 + word * 500,
        index * 6000 + (word + 1) * 500,
      ]),
    })),
  };
  await mockAudio(page);
  await page.route('**/api/audio/1?*', (route) => route.fulfill({ json: timing }));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/1', { waitUntil: 'domcontentloaded' });
  const original = await page.locator('#verse-2 > .arabic').textContent();
  await page.getByRole('button', { name: 'Putar murottal', exact: true }).click();
  await expect(page.locator('#verse-1')).toHaveAttribute('data-audio-active', 'true');
  await expect
    .poll(() => page.locator('audio').evaluate((el: HTMLAudioElement) => el.readyState))
    .toBeGreaterThan(1);
  await page.locator('audio').evaluate((el: HTMLAudioElement) => {
    el.currentTime = 6.2;
    el.dispatchEvent(new Event('timeupdate'));
  });
  await expect(page.locator('#verse-2')).toHaveAttribute('aria-current', 'true');
  await expect.poll(() => page.locator('#verse-2 [data-reciting]').count()).toBe(1);
  const strokes = page.locator('#verse-2 [data-reciting]');
  expect(await strokes.evaluate((el) => getComputedStyle(el).backgroundClip)).toBe('text');
  expect(
    await page.locator('#verse-2 > .arabic').evaluate((el) => getComputedStyle(el).backgroundColor),
  ).toBe('rgba(0, 0, 0, 0)');
  expect(await page.locator('#verse-2 > .arabic').textContent()).toBe(original);
  await expect(page.locator('#verse-2 > .arabic')).toBeInViewport();
  await page.getByRole('button', { name: 'Putar ayat 4', exact: true }).click();
  await expect
    .poll(() => page.locator('audio').evaluate((el: HTMLAudioElement) => el.currentTime))
    .toBeGreaterThanOrEqual(18);
  await page.locator('audio').evaluate((el: HTMLAudioElement) => {
    el.currentTime = 24.1;
    el.dispatchEvent(new Event('timeupdate'));
  });
  await expect(page.locator('#verse-5')).toHaveAttribute('data-audio-active', 'true');
  await expect(page.locator('audio')).toHaveCount(1);
  await page.getByRole('button', { name: 'Tutup pemutar murottal' }).click();
  await expect(page.locator('[data-audio-active]')).toHaveCount(0);
  await expect(page.locator('[data-reciting], [data-recited]')).toHaveCount(0);
});

test('missing word timings and other qaris follow the ayah queue without guessing word positions', async ({
  page,
}) => {
  await mockAudio(page);
  await page.route('**/api/audio/1?*', (route) =>
    route.fulfill({ status: 502, json: { error: 'Unavailable' } }),
  );
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/quran/1');
  for (const qari of ['05', '01']) {
    await page.getByRole('combobox', { name: 'Qari murottal', exact: true }).selectOption(qari);
    await page.getByRole('button', { name: 'Putar murottal', exact: true }).click();
    await expect(page.locator('#verse-1')).toHaveAttribute('aria-current', 'true');
    await expect
      .poll(() =>
        page.locator('audio').evaluate((el: HTMLAudioElement) => !el.paused && el.readyState > 1),
      )
      .toBe(true);
    await page
      .locator('audio')
      .evaluate((el: HTMLAudioElement) => el.dispatchEvent(new Event('ended')));
    await expect(page.locator('#verse-2')).toHaveAttribute('aria-current', 'true');
    await expect(page.locator('[data-reciting], [data-recited]')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Tandai sudah dibaca ayat 2', exact: true }),
    ).toHaveAttribute('aria-pressed', 'false');
    await page.getByRole('button', { name: 'Tutup pemutar murottal' }).click();
    await expect(page.locator('[data-audio-active]')).toHaveCount(0);
  }
});
