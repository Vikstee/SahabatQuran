import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { calendarDate, cities, clockTime, prayerSchedule } from '../../src/lib/prayer';

test('home reuses the live prayer card and opens the prayer module from the whole card', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-10T14:00:00Z'));
  await page.goto('/');
  const link = page.getByRole('link', { name: 'Buka jadwal salat', exact: true });
  await expect(page.locator('.fresh-avatar, .profile-button')).toHaveCount(0);
  await expect(page.locator('.app-header')).toHaveCSS('border-bottom-width', '0px');
  await expect(page.locator('.app-header')).toHaveCSS('border-radius', '999px');
  await expect(link.locator('.prayer-widget')).toHaveCSS('border-bottom-width', '0px');
  await expect(link.locator('.prayer-widget')).toHaveCSS('box-shadow', 'none');
  const profile = page.getByLabel('Buka menu profil', { exact: true });
  await profile.press('Enter');
  await expect(page.getByRole('link', { name: 'Profil & pengaturan', exact: true })).toBeVisible();
  await profile.press('Enter');
  await expect(link.locator('.prayer-widget')).toHaveAttribute('data-phase', 'night');
  await expect(page.locator('.prayer-widget')).toHaveCount(1);
  await expect(page.locator('.cinema-hero, .prayer-ribbon')).toHaveCount(0);
  const masthead = page.locator('.home-masthead');
  const night = await masthead.evaluate((el) => ({
    background: getComputedStyle(el).backgroundImage,
    radius: getComputedStyle(el).borderRadius,
    height: el.getBoundingClientRect().height,
  }));
  await page.clock.setFixedTime(new Date('2026-11-10T03:00:00Z'));
  await expect(masthead).toHaveAttribute('data-phase', 'morning');
  expect(await masthead.evaluate((el) => getComputedStyle(el).backgroundImage)).not.toBe(
    night.background,
  );
  expect(await masthead.evaluate((el) => getComputedStyle(el).borderRadius)).toBe(night.radius);
  expect((await masthead.boundingBox())!.height).toBeCloseTo(night.height, 0);
  await page.clock.setFixedTime(new Date('2026-11-10T14:00:00Z'));
  await expect(masthead).toHaveAttribute('data-phase', 'night');
  const time = await link.locator('.next-prayer > strong').innerText();
  await link.click();
  await expect(page).toHaveURL(/\/salat$/);
  await expect(page.locator('.next-prayer > strong')).toHaveText(time);
});

test('daylight changes the card illustration and home atmosphere without changing the card layout', async ({
  page,
}) => {
  const times = prayerSchedule(cities[0], new Date('2026-11-13T03:00:00Z'));
  const samples = [
    { phase: 'night', at: new Date(+times[5].time + 3600000), body: 'moon' },
    { phase: 'dawn', at: new Date((+times[0].time + +times[1].time) / 2), body: 'sun' },
    { phase: 'morning', at: new Date((+times[1].time + +times[2].time) / 2), body: 'sun' },
    { phase: 'day', at: new Date((+times[2].time + +times[3].time) / 2), body: 'sun' },
    { phase: 'afternoon', at: new Date((+times[3].time + +times[4].time) / 2), body: 'sun' },
    { phase: 'dusk', at: new Date((+times[4].time + +times[5].time) / 2), body: 'moon' },
  ];
  await page.clock.setFixedTime(samples[0].at);
  await page.goto('/');
  const card = page.locator('.prayer-widget'),
    masthead = page.locator('.home-masthead');
  const initial = await card.boundingBox();
  const colors = new Set<string>();
  const expectAlignedSun = async () => {
    const geometry = await masthead.locator('.home-sun').evaluate((el) => {
      const disc = el.querySelector<SVGCircleElement>('.home-sun-disc')!;
      const rays = el.querySelector<SVGPathElement>('.home-sun-rays path')!;
      const center = new DOMPoint(disc.cx.baseVal.value, disc.cy.baseVal.value).matrixTransform(
        disc.getScreenCTM()!,
      );
      const origin = rays.getPointAtLength(0).matrixTransform(rays.getScreenCTM()!);
      const rect = disc.getBoundingClientRect();
      return {
        offset: Math.hypot(center.x - origin.x, center.y - origin.y),
        width: rect.width,
        height: rect.height,
      };
    });
    expect(geometry.offset).toBeLessThan(0.1);
    expect(geometry.width).toBeCloseTo(46, 0);
    expect(geometry.height).toBeCloseTo(geometry.width, 0);
  };
  for (const { phase, at, body } of samples) {
    await page.clock.setFixedTime(at);
    await expect(masthead).toHaveAttribute('data-phase', phase);
    await expect(card.locator('.lunar-preview')).toHaveAttribute('data-body', body);
    await expect(card.locator('.lunar-preview')).toHaveAccessibleName(
      body === 'sun' ? /Ilustrasi Matahari/ : /Ilustrasi (Bulan|Sabit|Perbani|Cembung|Purnama)/,
    );
    await expect(card.locator('.lunar-preview .day-sun')).toHaveCount(body === 'sun' ? 1 : 0);
    await expect(masthead.locator('.home-daylight')).toHaveCount(phase === 'night' ? 0 : 1);
    if (['morning', 'day', 'afternoon'].includes(phase)) {
      await expect(masthead.locator('.home-daylight')).toHaveCSS('pointer-events', 'none');
      await expectAlignedSun();
    } else if (phase !== 'night') {
      await expect(masthead.locator('.home-sun')).not.toBeVisible();
    }
    const rect = (await card.boundingBox())!;
    expect(rect.height).toBeCloseTo(initial!.height, 0);
    expect(rect.width).toBeCloseTo(initial!.width, 0);
    colors.add(await masthead.evaluate((el) => getComputedStyle(el).backgroundImage));
    if (test.info().project.name === 'edge')
      await page.screenshot({ path: `artifacts/preview/home-${phase}.png` });
  }
  expect(colors.size).toBe(6);
  await page.clock.setFixedTime(samples.find((sample) => sample.phase === 'afternoon')!.at);
  await expect(masthead).toHaveAttribute('data-phase', 'afternoon');
  const frontCloud = masthead.locator('.home-day-clouds-front').first();
  const cloudTransform = await frontCloud.evaluate((el) => getComputedStyle(el).transform);
  await expect
    .poll(() => frontCloud.evaluate((el) => getComputedStyle(el).transform))
    .not.toBe(cloudTransform);
  await expect(frontCloud).toHaveCSS('animation-duration', '12s');
  if (test.info().project.name === 'edge') {
    for (const width of [320, 430, 1280]) {
      await page.setViewportSize({ width, height: 932 });
      await expectAlignedSun();
      expect(
        await page
          .locator('.phone .content')
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      const axe = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
        .analyze();
      expect(axe.violations.map((item) => item.id)).toEqual([]);
      await page.screenshot({ path: `artifacts/preview/home-afternoon-${width}.png` });
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const cloud of await page.locator('.home-day-clouds').all())
      await expect(cloud).toHaveCSS('animation-name', 'none');
  }
  await page.clock.setFixedTime(samples[0].at);
  await expect(masthead.locator('.home-daylight')).toHaveCount(0);
  await expect(card.locator('.lunar-preview')).toHaveAttribute('data-body', 'moon');
});

test('mini murottal dismisses in either direction, cancels a short swipe and closes with keyboard', async ({
  page,
}) => {
  for (const direction of [-1, 1, 0]) {
    await page.goto('/quran/audio');
    await page.locator('.queue-track').first().click();
    await page.getByRole('link', { name: 'Buka ayat & makna', exact: true }).click();
    const mini = page.getByRole('region', { name: 'Pemutar murottal', exact: true });
    await expect(mini).toBeVisible();
    if (direction) {
      const box = (await mini.boundingBox())!;
      const startX = box.x + box.width * 0.44,
        y = box.y + box.height / 2;
      await page.mouse.move(startX, y);
      await page.mouse.down();
      await page.mouse.move(startX + direction * 20, y, { steps: 3 });
      await page.mouse.up();
      await expect(mini).toBeVisible();
      await expect(mini).toHaveCSS('translate', 'none');
      await page.mouse.move(startX, y);
      await page.mouse.down();
      await page.mouse.move(startX + direction * 110, y, { steps: 10 });
      await page.mouse.up();
    } else {
      const close = page.getByRole('button', { name: 'Tutup pemutar murottal', exact: true });
      await close.focus();
      await close.press('Enter');
    }
    await expect(mini).toHaveCount(0);
    await expect(page).toHaveURL(/\/quran\/1(?:\?|$)/);
    await expect(page.locator('audio')).toHaveCount(1);
    await expect(page.locator('audio')).not.toHaveAttribute('src', /.+/);
    expect(await page.locator('audio').evaluate((el: HTMLAudioElement) => el.paused)).toBe(true);
  }
});

test('per-time ringtone and duration persist; preview stops automatically and can be cancelled', async ({
  page,
}) => {
  const date = new Date('2026-11-10T00:00:00Z');
  await page.clock.setFixedTime(date);
  await page.addInitScript(() => {
    class NotificationMock {
      static permission = 'denied';
      static async requestPermission() {
        return 'denied';
      }
    }
    Object.defineProperty(window, 'Notification', { configurable: true, value: NotificationMock });
  });
  await page.goto('/salat');
  await expect(page.locator('.prayer-row')).toHaveCount(7);
  await expect(page.locator('.prayer-row[data-prayer="Imsak"] strong')).toHaveText('Imsak');
  await expect(page.locator('.prayer-row[data-prayer="Terbit"] strong')).toHaveText('Syuruq');
  await page.getByRole('button', { name: 'Atur suara Subuh', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Pengingat Subuh', exact: true });
  const supportsAudio = await page.evaluate(
    () =>
      !!(
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: unknown }).webkitAudioContext
      ),
  );
  await dialog.getByRole('combobox', { name: 'Nada pengingat', exact: true }).selectOption('bell');
  await dialog.getByRole('combobox', { name: 'Lama dering', exact: true }).selectOption('5');
  await dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true }).click();
  if (supportsAudio) {
    await expect(
      dialog.getByRole('button', { name: 'Hentikan contoh', exact: true }),
    ).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true })).toBeVisible(
      { timeout: 8000 },
    );
    await dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true }).click();
    await dialog.getByRole('button', { name: 'Hentikan contoh', exact: true }).click();
    await expect(
      dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true }),
    ).toBeVisible();
  } else {
    await expect(dialog.getByRole('alert')).toContainText('Suara belum dapat diputar');
  }
  await dialog.getByRole('button', { name: 'Simpan suara', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Atur suara Subuh', exact: true })).toHaveText('5');
  await page.reload();
  await page.getByRole('button', { name: 'Atur suara Subuh', exact: true }).click();
  await expect(dialog.getByRole('combobox', { name: 'Nada pengingat', exact: true })).toHaveValue(
    'bell',
  );
  await expect(dialog.getByRole('combobox', { name: 'Lama dering', exact: true })).toHaveValue('5');
  await dialog
    .getByRole('combobox', { name: 'Nada pengingat', exact: true })
    .selectOption('silent');
  await expect(
    dialog.getByRole('button', { name: 'Dengarkan contoh', exact: true }),
  ).toBeDisabled();
  await expect(dialog.getByRole('combobox', { name: 'Lama dering', exact: true })).toBeDisabled();
  await dialog.getByRole('button', { name: 'Tutup pengaturan suara', exact: true }).click();
  await page.getByRole('button', { name: 'Pengingat Subuh', exact: true }).click();
  await page.getByRole('button', { name: 'Aktifkan pengingat', exact: true }).click();
  if (!supportsAudio) {
    await expect(
      page.getByRole('alert').filter({ hasText: 'Izin notifikasi belum diberikan' }),
    ).toBeVisible();
    return;
  }
  await expect(page.getByRole('button', { name: 'Matikan pengingat', exact: true })).toBeVisible();
  const fajr = prayerSchedule(cities[0], date)[0].time;
  await page.clock.setFixedTime(new Date(+fajr - 5 * 60000 + 1000));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(page.locator('.prayer-alarm-banner')).toContainText('Pengingat Subuh');
  await page.getByRole('button', { name: 'Hentikan dering', exact: true }).click();
  await expect(page.locator('.prayer-alarm-banner')).toHaveCount(0);
});

test('reader uses one responsive settings panel, working preferences and surah-specific Arabic photo cards', async ({
  page,
}) => {
  await page.goto('/quran/1');
  await expect(page.locator('.reader-verse')).toHaveCount(7);
  await expect(page.locator('.reader-controls')).toHaveCount(1);
  await expect(page.locator('.reader-controls input[type="checkbox"]')).toHaveCount(4);
  await expect(page.locator('.reader-controls select')).toHaveCount(3);
  await expect(page.locator('.reader-study-controls')).toHaveCount(0);
  await expect(page.locator('.reader-filter-fields')).toBeHidden();
  await page.locator('.reader-filter-options > summary').click();
  await expect(page.locator('.qp-arabic-name')).toHaveText(
    await page.locator('.reader-surah-name').innerText(),
  );
  await page.getByLabel('Terjemahan', { exact: true }).uncheck();
  await expect(page.locator('.verse-translation').first()).toBeHidden();
  await page.getByLabel('Terjemahan', { exact: true }).check();
  await expect(page.locator('.verse-translation').first()).toBeVisible();
  await page.getByLabel('Latin', { exact: true }).check();
  await expect(page.locator('.verse-latin').first()).toBeVisible();
  const normalSize = await page
    .locator('.reader-verse > .arabic')
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  await page.getByLabel('Arab besar', { exact: true }).check();
  const largeSize = await page
    .locator('.reader-verse > .arabic')
    .first()
    .evaluate((el) => parseFloat(getComputedStyle(el).fontSize));
  expect(largeSize).toBeGreaterThan(normalSize);
  await page.reload();
  await expect(page.getByLabel('Latin', { exact: true })).toBeChecked();
  await page.locator('.reader-filter-options > summary').click();
  await page.getByLabel('Warna tajwid', { exact: true }).check();
  await expect(page.locator('.tajwid-color-key')).toBeHidden();
  await page.locator('.tajwid-guide-disclosure > summary').click();
  await expect(page.locator('.tajwid-color-key button')).toHaveCount(7);
  for (const width of [320, 360, 430, 768, 1280, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const contained = await page.locator('.reader-controls').evaluate((panel) => {
      const bounds = panel.getBoundingClientRect();
      return (
        [...panel.querySelectorAll('label, select, a, button, summary')].every((el) => {
          const box = el.getBoundingClientRect();
          return (
            box.left >= bounds.left &&
            box.right <= bounds.right &&
            box.top >= bounds.top &&
            box.bottom <= bounds.bottom
          );
        }) && panel.scrollWidth <= panel.clientWidth
      );
    });
    expect(contained).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(
      false,
    );
  }
  await page.locator('.reader-filter-options > summary').click();
  await expect(page.locator('.reader-filter-fields')).toBeHidden();
  await expect(page.locator('.tajwid-color-key')).toBeVisible();
  await page.locator('.tajwid-guide-disclosure > summary').focus();
  await page.keyboard.press('Enter');
  await expect(page.locator('.tajwid-color-key')).toBeHidden();
  expect((await page.locator('.reader-controls').boundingBox())!.height).toBeLessThan(210);
  await page.locator('.reader-filter-options > summary').click();
  await expect(page.getByLabel('Latin', { exact: true })).toBeChecked();
  await expect(page.getByLabel('Arab besar', { exact: true })).toBeChecked();
  const photos = new Set<string>();
  for (const surah of [1, 18, 55, 67, 89, 112]) {
    await page.goto(`/quran/${surah}`);
    await expect(page.locator('.qp-arabic-name')).toBeVisible();
    const fit = await page.locator('.qp-arabic-name').evaluate((box) => {
      const outer = box.getBoundingClientRect(),
        inner = box.querySelector('span')!.getBoundingClientRect();
      return inner.width <= outer.width && inner.height <= outer.height;
    });
    expect(fit).toBe(true);
    photos.add(
      await page
        .locator('.quran-player-widget .surah-backdrop')
        .evaluate((el) => (el as HTMLElement).style.backgroundImage),
    );
  }
  expect(photos.size).toBe(6);
});

test('audio drag previews locally and seeks once on release; full player has one backdrop', async ({
  page,
}) => {
  await page.goto('/quran/audio');
  await expect(page.locator('.queue-track')).toHaveCount(114);
  await page.locator('.queue-track').first().click();
  await page.evaluate(() => {
    const audio = document.querySelector('audio')!;
    audio.pause();
    let position = 0;
    (window as unknown as { seekCalls: number[] }).seekCalls = [];
    Object.defineProperty(audio, 'duration', { configurable: true, get: () => 300 });
    Object.defineProperty(audio, 'currentTime', {
      configurable: true,
      get: () => position,
      set: (value: number) => {
        position = value;
        (window as unknown as { seekCalls: number[] }).seekCalls.push(value);
      },
    });
    audio.dispatchEvent(new Event('durationchange'));
  });
  const slider = page.getByRole('slider', { name: 'Posisi pemutaran', exact: true });
  await expect(slider).toBeEnabled();
  await slider.dispatchEvent('pointerdown', { pointerId: 1 });
  for (const value of ['50', '100', '180']) {
    await slider.evaluate((el, value) => {
      const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!;
      setter.call(el, value);
      el.dispatchEvent(new Event('input', { bubbles: true }));
      el.dispatchEvent(new Event('change', { bubbles: true }));
    }, value);
    await expect(slider).toHaveValue(value);
  }
  expect(
    await page.evaluate(() => (window as unknown as { seekCalls: number[] }).seekCalls),
  ).toEqual([]);
  await slider.dispatchEvent('pointerup', { pointerId: 1 });
  expect(
    await page.evaluate(() => (window as unknown as { seekCalls: number[] }).seekCalls),
  ).toEqual([180]);
  await expect(page.locator('.player-times time').first()).toHaveText('3:00');
  await expect(page.locator('.full-player .surah-backdrop')).toHaveCount(1);
  await expect(page.locator('.full-player .album-cover')).toHaveCount(0);
  await expect(page.locator('.full-player > .tiny-source')).toHaveCount(0);
  await expect(page.locator('.player-arabic-name')).toBeVisible();
});

test('prayer clock, next highlight and selected dates follow the chosen region and real time', async ({
  page,
}) => {
  const now = new Date('2026-11-10T03:00:00Z');
  await page.clock.setFixedTime(now);
  await page.goto('/salat');
  await page.locator('.location-disclosure summary').click();
  for (const [city, timezone] of [
    ['Jakarta', 'Asia/Jakarta'],
    ['Makassar', 'Asia/Makassar'],
    ['Jayapura', 'Asia/Jayapura'],
  ]) {
    await page.getByLabel('Pilih kota', { exact: true }).selectOption(city);
    await expect(page.locator('.prayer-widget-top time b')).toHaveText(clockTime(now, timezone));
    await expect(page.getByLabel('Zona waktu lokasi', { exact: true })).toHaveValue(timezone);
    const nextRow = page.locator('.prayer-row.next');
    await expect(nextRow).toHaveCount(1);
    const firstRow = page.locator('.prayer-row').first();
    expect(
      Math.abs((await nextRow.boundingBox())!.x - (await firstRow.boundingBox())!.x),
    ).toBeLessThan(1);
    expect(
      Math.abs(
        (await nextRow.locator('time').boundingBox())!.x -
          (await firstRow.locator('time').boundingBox())!.x,
      ),
    ).toBeLessThan(1);
    const instant = new Date((await nextRow.locator('time').getAttribute('datetime'))!);
    expect(+instant).toBeGreaterThan(+now);
    await expect(page.locator('.next-prayer h2')).toHaveText(
      await nextRow.locator('strong').innerText(),
    );
    await expect(nextRow.locator('time')).toHaveText(clockTime(instant, timezone));
  }
  await page.getByLabel('Pilih kota', { exact: true }).selectOption('Jakarta');
  const before = await page.locator('.prayer-row.next strong').innerText();
  const boundary = new Date(
    (await page.locator('.prayer-row.next time').getAttribute('datetime'))!,
  );
  await page.clock.setFixedTime(new Date(+boundary + 1000));
  await expect(page.locator('.next-prayer h2')).not.toHaveText(before);
  await expect(page.locator('.prayer-row.passed').filter({ hasText: before })).toHaveCount(1);
  await page.clock.setFixedTime(new Date('2026-11-10T16:30:00Z'));
  await expect(page.locator('.next-prayer > small')).toContainText('BESOK');
  await expect(page.locator('.prayer-row.next')).toHaveCount(0);
  await expect(page.locator('.prayer-row.passed')).toHaveCount(7);
  await page.getByRole('button', { name: 'Hari berikutnya', exact: true }).click();
  await expect(page.locator('.prayer-row.next strong')).toHaveText('Imsak');
  await page.getByRole('button', { name: 'Kembali ke hari ini', exact: true }).click();
  await expect(page.locator('.prayer-row.next')).toHaveCount(0);
  await page.getByLabel('Pilih kota', { exact: true }).selectOption('Jayapura');
  await expect(page.locator('.prayer-widget-top time b')).toHaveText('01:30');
  await expect(page.locator('.calendar-day strong')).toContainText('11 November');
  await expect(page.locator('.prayer-row.next strong')).toHaveText('Imsak');
});

test('Imsak stays next before its time and only passes at the local boundary', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-10T16:54:00Z'));
  await page.goto('/salat');
  await page.locator('.location-disclosure summary').click();
  await page.getByLabel('Pilih kota', { exact: true }).selectOption('Surabaya');
  await page.getByRole('button', { name: 'Hari berikutnya', exact: true }).click();
  const imsak = page.locator('.prayer-row[data-prayer="Imsak"]');
  await expect(imsak).toHaveClass('prayer-row next');
  const boundary = new Date((await imsak.locator('time').getAttribute('datetime'))!);
  await page.clock.setFixedTime(new Date(+boundary - 1000));
  await expect(imsak).toHaveClass('prayer-row next');
  await expect(page.locator('.next-prayer h2')).toHaveText('Subuh');
  await page.clock.setFixedTime(boundary);
  await expect(imsak).toHaveClass('prayer-row passed');
  await expect(page.locator('.prayer-row.next strong')).toHaveText('Subuh');
  await page.clock.setFixedTime(new Date('2026-11-11T13:00:00Z'));
  await expect(page.locator('.prayer-row.next')).toHaveCount(0);
});

test('monthly source and today highlight follow the selected province, not the device city', async ({
  page,
}) => {
  const now = new Date('2026-11-10T16:30:00Z');
  await page.clock.setFixedTime(now);
  await page.goto('/salat/bulanan');
  await expect(page.locator('.monthly-table tbody tr')).toHaveCount(30);
  await expect(page.locator('.monthly-table tr.today td').first()).toHaveText(
    String(calendarDate(now, 'Asia/Jakarta').day),
  );
  await page.getByRole('button', { name: 'Jadwal wilayah', exact: true }).click();
  await page.getByRole('combobox', { name: 'Provinsi', exact: true }).selectOption('Bali');
  await expect(page.locator('.monthly-table tbody tr')).toHaveCount(30, { timeout: 30000 });
  await expect(page.locator('.monthly-table caption')).toContainText(
    await page.getByRole('combobox', { name: 'Kabupaten/kota', exact: true }).inputValue(),
  );
  await expect(page.locator('.source-badge')).toContainText('Asia/Makassar');
  await expect(page.locator('.monthly-table tr.today td').first()).toHaveText('11');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Unduh jadwal CSV', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('salat-2026-11.csv');
});

test('prayer bells select individual or all prayers, persist preferences and notify once at the selected lead time', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window as unknown as { deliveries: { title: string }[]; failNext?: boolean };
    state.deliveries = [];
    class NotificationMock {
      static permission = 'granted';
      static async requestPermission() {
        return 'granted';
      }
    }
    Object.defineProperty(window, 'Notification', { configurable: true, value: NotificationMock });
    Object.defineProperty(navigator.serviceWorker, 'getRegistration', {
      configurable: true,
      value: async () => ({
        showNotification: async (title: string) => {
          if (state.failNext) {
            state.failNext = false;
            throw new Error('Temporary delivery failure');
          }
          state.deliveries.push({ title });
        },
      }),
    });
  });
  const date = new Date('2026-11-10T00:00:00Z');
  await page.clock.setFixedTime(date);
  await page.goto('/salat');
  await page.getByRole('button', { name: 'Pengingat Subuh', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Pengingat Subuh', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('.reminder-settings')).toHaveAttribute('open', '');
  await page.getByRole('combobox', { name: 'Waktu pengingat', exact: true }).selectOption('10');
  await page.getByRole('button', { name: 'Pilih semua waktu', exact: true }).click();
  await expect(page.locator('.prayer-reminder-toggle[aria-pressed="true"]')).toHaveCount(7);
  await page.getByRole('button', { name: 'Aktifkan pengingat', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Matikan pengingat', exact: true })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('combobox', { name: 'Periode kalender', exact: true }).selectOption('30');
  await expect(page.getByRole('button', { name: 'Simpan ke kalender', exact: true })).toHaveCount(
    1,
  );
  await expect(page.locator('.reminder-settings input[type="checkbox"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Simpan ke kalender', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('pengingat-salat-30-hari.ics');
  await page.reload();
  await expect(page.locator('.prayer-reminder-toggle[aria-pressed="true"]')).toHaveCount(7);
  await page.locator('.reminder-settings summary').click();
  await expect(page.getByRole('combobox', { name: 'Waktu pengingat', exact: true })).toHaveValue(
    '10',
  );
  const fajr = prayerSchedule(cities[0], date)[0].time;
  await page.evaluate(() => {
    (window as unknown as { failNext: boolean }).failNext = true;
  });
  await page.clock.setFixedTime(new Date(+fajr - 10 * 60000 + 1000));
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect(
    page.getByText('Notifikasi tidak dapat dikirim. Gunakan pengingat kalender.', { exact: true }),
  ).toBeVisible();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await expect
    .poll(() =>
      page.evaluate(() => (window as unknown as { deliveries: unknown[] }).deliveries.length),
    )
    .toBe(1);
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  expect(
    await page.evaluate(
      () => (window as unknown as { deliveries: { title: string }[] }).deliveries,
    ),
  ).toEqual([{ title: 'Subuh 10 menit lagi' }]);
});
