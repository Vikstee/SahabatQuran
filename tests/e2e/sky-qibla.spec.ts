import { test, expect } from '@playwright/test';
import { cities, clockTime, prayerSchedule } from '../../src/lib/prayer';
import { hijriDate } from '../../src/features/prayer/lunar';

test('mosque background and draggable sheet follow local time with one prayer card and one schedule', async ({
  page,
}) => {
  await page.setViewportSize({ width: 430, height: 932 });
  await page.clock.setFixedTime(new Date('2026-11-10T14:00:00Z'));
  await page.goto('/salat');
  const atmosphere = page.locator('.prayer-atmosphere');
  await expect(atmosphere).toHaveAttribute('data-sky', 'night');
  await expect(atmosphere).toHaveAttribute('data-body', 'moon');
  await expect(page.locator('.prayer-widget')).toHaveCount(1);
  await expect(atmosphere.locator('button, a, time, h2')).toHaveCount(0);
  await expect(atmosphere).toHaveCSS('border-radius', '0px');
  await expect(atmosphere).toHaveCSS('box-shadow', 'none');
  await expect(page.locator('.prayer-list')).toHaveCount(1);
  await expect(page.locator('.prayer-row')).toHaveCount(7);
  const handle = page.locator('.experience-handle');
  const sheet = page.locator('.experience-sheet');
  const content = page.getByRole('region', { name: 'Jadwal dan pengaturan salat', exact: true });
  const cardHeight = (await page.locator('.prayer-widget').boundingBox())!.height;
  const heroHeight = (await page.locator('.experience-hero').boundingBox())!.height;
  await expect(handle).toHaveAttribute('aria-expanded', 'false');
  const frames = await handle.evaluate(async (button) => {
    const panel = button.parentElement!;
    const frames: { top: number; radius: string }[] = [];
    (button as HTMLButtonElement).click();
    const started = performance.now();
    while (performance.now() - started < 450) {
      await new Promise(requestAnimationFrame);
      frames.push({
        top: panel.getBoundingClientRect().top,
        radius: getComputedStyle(panel).borderTopLeftRadius,
      });
    }
    return frames;
  });
  expect(new Set(frames.map((frame) => Math.round(frame.top))).size).toBeGreaterThan(3);
  for (let i = 1; i < frames.length; i++)
    expect(frames[i].top).toBeLessThanOrEqual(frames[i - 1].top + 1);
  expect(frames.every((frame) => frame.radius === '28px')).toBe(true);
  await expect(handle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.experience-card')).toHaveCSS('opacity', '0');
  await expect(page.locator('.experience-compact')).toHaveCSS('opacity', '1');
  await expect(page.locator('.experience-compact h2')).toHaveText('Menuju Salat Subuh');
  await expect(page.locator('.experience-compact time')).toHaveText('04:06');
  await expect(page.locator('.experience-compact p')).toContainText('menit lagi');
  const locationTop = (await page.locator('.location-disclosure summary').boundingBox())!.y;
  const handleBox = (await handle.boundingBox())!;
  expect(locationTop).toBeGreaterThanOrEqual(handleBox.y + handleBox.height - 1);
  const sheetTop = (await sheet.boundingBox())!.y;
  await content.evaluate((el) => el.scrollBy(0, 500));
  expect(await content.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  expect((await sheet.boundingBox())!.y).toBeCloseTo(sheetTop, 0);
  expect(await page.locator('.scroll').evaluate((el) => el.scrollTop)).toBe(0);
  expect((await page.locator('.experience-hero').boundingBox())!.height).toBe(heroHeight);
  expect((await page.locator('.prayer-widget').boundingBox())!.height).toBe(cardHeight);
  await handle.press('Enter');
  await expect(handle).toHaveAttribute('aria-expanded', 'false');
  await expect(page.locator('.experience-card')).toHaveCSS('opacity', '1');
  expect(await content.evaluate((el) => el.scrollTop)).toBe(0);
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
  await page.mouse.down();
  await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2 - 300, { steps: 8 });
  await page.mouse.up();
  await expect(handle).toHaveAttribute('aria-expanded', 'true');
  await handle.press('Enter');
  await expect(page.locator('.experience-card')).toHaveCSS('opacity', '1');
  await page.locator('.prayer-experience').dispatchEvent('wheel', { deltaY: 100 });
  await expect(handle).toHaveAttribute('aria-expanded', 'true');
  await expect(page.locator('.experience-card')).toHaveCSS('opacity', '0');
  await expect(page.locator('.experience-compact')).toHaveCSS('opacity', '1');
  await handle.press('Enter');
  await expect(page.locator('.experience-card')).toHaveCSS('opacity', '1');
  const sunrise = prayerSchedule(cities[0], new Date('2026-11-10T03:00:00Z'))[1].time;
  await page.clock.setFixedTime(new Date(+sunrise + 3600000));
  await expect(atmosphere).toHaveAttribute('data-sky', 'morning');
  await expect(atmosphere).toHaveAttribute('data-body', 'sun');
  await expect(page.locator('.next-prayer h2')).toHaveText('Zuhur');
});

test('moon illustration and phase label follow the local Hijri date', async ({ page }) => {
  const dates = Array.from({ length: 32 }, (_, i) => new Date(Date.UTC(2026, 10, i + 1, 14)));
  const crescent = dates.find((date) => hijriDate(cities[0], date).day === 1)!;
  const full = dates.find((date) => hijriDate(cities[0], date).day === 15)!;
  await page.clock.setFixedTime(crescent);
  await page.goto('/salat');
  const preview = page.locator('.lunar-preview');
  await expect(preview).toHaveAccessibleName(/Ilustrasi Sabit muda, 1 /);
  await expect(page.locator('.sky-state')).toHaveText('Malam · Sabit muda');
  const crescentPath = await preview.locator('path').getAttribute('d');
  await page.clock.setFixedTime(full);
  await expect(preview).toHaveAccessibleName(/Ilustrasi Purnama, 15 /);
  await expect(page.locator('.sky-state')).toHaveText('Malam · Purnama');
  await expect(preview.locator('path')).not.toHaveAttribute('d', crescentPath!);
  await expect(preview).toBeVisible();
  await expect(page.locator('.calendar-day small')).toHaveText(hijriDate(cities[0], full).label);
});

test('night animation keeps moving after Isya, crosses midnight and returns to daylight', async ({
  page,
}) => {
  await page.clock.setFixedTime(new Date('2026-11-10T14:00:00Z'));
  await page.goto('/salat');
  const widget = page.locator('.prayer-widget');
  await expect(widget).toHaveAttribute('data-phase', 'night');
  await expect(widget).toHaveAttribute('data-body', 'moon');
  const before = await page.locator('.prayer-sun').getAttribute('style');
  await page.clock.setFixedTime(new Date('2026-11-10T14:30:00Z'));
  await expect(page.locator('.prayer-sun')).not.toHaveAttribute('style', before!);
  await page.clock.setFixedTime(new Date('2026-11-10T17:01:00Z'));
  await expect(widget).toHaveAttribute('data-phase', 'night');
  const times = prayerSchedule(cities[0], new Date('2026-11-11T03:00:00Z'));
  await page.clock.setFixedTime(new Date(+times[1].time + 1000));
  await expect(widget).toHaveAttribute('data-phase', 'morning');
  await expect(widget).toHaveAttribute('data-body', 'sun');
  await page.clock.setFixedTime(new Date(+times[4].time + 1000));
  await expect(widget).toHaveAttribute('data-phase', 'dusk');
  await expect(widget).toHaveAttribute('data-body', 'moon');
});

test('one arc continues through Magrib and Isya and only resets to the sun at Subuh', async ({
  page,
}) => {
  const today = prayerSchedule(cities[0], new Date('2026-11-13T03:00:00Z'));
  const following = prayerSchedule(cities[0], today[4].time, 1);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.setFixedTime(new Date(+today[0].time + 1000));
  await page.goto('/');
  const widget = page.locator('.prayer-widget');
  const labels = widget.locator('.curve-labels-track > div[aria-hidden="false"]');
  const marker = widget.locator('.prayer-sun');
  const originalMarker = await marker.elementHandle();
  const arc = await widget.locator('.prayer-arc').elementHandle();
  let previous = -1;
  for (const at of [
    new Date(+today[0].time + 1000),
    new Date(+today[4].time - 1000),
    new Date(+today[4].time + 1000),
    new Date(+today[5].time - 1000),
    new Date(+today[5].time + 1000),
    new Date(+today[5].time + 3600000),
    new Date('2026-11-13T16:59:00Z'),
    new Date('2026-11-13T17:01:00Z'),
    new Date(+following[0].time - 1000),
  ]) {
    await page.clock.setFixedTime(at);
    await expect(widget.locator('.prayer-widget-top time')).toHaveAttribute(
      'datetime',
      at.toISOString(),
    );
    const night = at >= today[5].time;
    await expect(widget).toHaveAttribute('data-body', at < today[4].time ? 'sun' : 'moon');
    await expect(widget).toHaveAttribute('data-curve', night ? 'night' : 'day');
    await expect(labels.locator('span')).toHaveText(
      night
        ? ['Jumat', 'Asar', 'Magrib', 'Isya', 'Subuh']
        : ['Subuh', 'Jumat', 'Asar', 'Magrib', 'Isya'],
    );
    await expect(widget.locator('.prayer-arc')).toHaveCount(1);
    expect(await originalMarker!.evaluate((el) => el.isConnected)).toBe(true);
    const geometry = await marker.evaluate((el) => {
      const path = el.parentElement!.querySelector<SVGPathElement>('.prayer-arc')!;
      const progress = parseFloat(getComputedStyle(el).offsetDistance) / 100;
      const expected = path
        .getPointAtLength(path.getTotalLength() * progress)
        .matrixTransform(path.getScreenCTM()!);
      const actual = new DOMPoint(0, 0).matrixTransform((el as SVGGElement).getScreenCTM()!);
      return { progress, error: Math.hypot(expected.x - actual.x, expected.y - actual.y) };
    });
    expect(geometry.error).toBeLessThan(1);
    expect(geometry.progress).toBeGreaterThan(previous);
    previous = geometry.progress;
    if (night) {
      await expect(labels.last().locator('time')).toHaveAttribute(
        'datetime',
        following[0].time.toISOString(),
      );
      await expect(labels.last().locator('time')).toHaveText(
        clockTime(following[0].time, cities[0].timezone),
      );
      await expect(widget.locator('.curve-labels .upcoming span')).toHaveText('Subuh');
    }
  }
  expect(previous).toBeGreaterThan(0.999);
  if (test.info().project.name === 'edge')
    await page.screenshot({ path: 'artifacts/preview/home-single-arc-night.png' });
  await page.clock.setFixedTime(following[0].time);
  await expect(widget.locator('.prayer-widget-top time')).toHaveAttribute(
    'datetime',
    following[0].time.toISOString(),
  );
  await expect(widget).toHaveAttribute('data-body', 'sun');
  await expect(marker).toHaveCSS('offset-distance', '0%');
  expect(await originalMarker!.evaluate((el) => el.isConnected)).toBe(false);
  expect(await arc!.evaluate((el) => el.isConnected)).toBe(true);
  await expect(labels.locator('span')).toHaveText(['Subuh', 'Zuhur', 'Asar', 'Magrib', 'Isya']);
});

test('Isya slides the prayer labels smoothly while the moon continues on the same arc', async ({
  page,
}) => {
  const schedule = prayerSchedule(cities[0], new Date('2026-11-13T03:00:00Z'));
  await page.clock.setFixedTime(new Date(+schedule[5].time - 1000));
  await page.goto('/salat');
  const widget = page.locator('.prayer-widget');
  const labels = widget.locator('.curve-labels-track > div[aria-hidden="false"]');
  const track = widget.locator('.curve-labels-track');
  const marker = widget.locator('.prayer-sun');
  await expect(widget).toHaveAttribute('data-body', 'moon');
  await expect(labels.locator('span')).toHaveText(['Subuh', 'Jumat', 'Asar', 'Magrib', 'Isya']);
  const before = await marker.evaluate((el) => parseFloat(getComputedStyle(el).offsetDistance));
  await page.clock.setFixedTime(new Date(+schedule[5].time + 1000));
  await expect(widget).toHaveAttribute('data-curve', 'night');
  const frames = await track.evaluate(async (el) => {
    const marker = el.closest('.prayer-widget')!.querySelector('.prayer-sun')!;
    const frames: { x: number; progress: number }[] = [];
    const started = performance.now();
    while (performance.now() - started < 1150) {
      await new Promise(requestAnimationFrame);
      frames.push({
        x: new DOMMatrix(getComputedStyle(el).transform).m41,
        progress: parseFloat(getComputedStyle(marker).offsetDistance),
      });
    }
    return frames;
  });
  expect(new Set(frames.map((frame) => Math.round(frame.x))).size).toBeGreaterThan(3);
  for (let i = 1; i < frames.length; i++)
    expect(frames[i].x).toBeLessThanOrEqual(frames[i - 1].x + 0.1);
  expect(frames.every((frame) => frame.progress >= before - 0.001)).toBe(true);
  const width = (await widget.locator('.curve-labels').boundingBox())!.width;
  expect(frames.at(-1)!.x).toBeCloseTo(-width / 5, 0);
  await expect(labels.locator('span')).toHaveText(['Jumat', 'Asar', 'Magrib', 'Isya', 'Subuh']);
  if (test.info().project.name === 'edge')
    await page.screenshot({ path: 'artifacts/preview/prayer-single-arc-slide.png' });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(track).toHaveCSS('transition-duration', '0s');
});

test('3D qibla supports manual controls, permission-based orientation and denial without using a camera', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const state = window as unknown as { cameraRequested: boolean; orientationRequests: boolean[] };
    state.cameraRequested = false;
    state.orientationRequests = [];
    if (navigator.mediaDevices)
      Object.defineProperty(navigator.mediaDevices, 'getUserMedia', {
        configurable: true,
        value: () => {
          state.cameraRequested = true;
          return Promise.reject(new Error('Camera must not be used'));
        },
      });
    Object.defineProperty(DeviceOrientationEvent, 'requestPermission', {
      configurable: true,
      value: async (absolute: boolean) => {
        state.orientationRequests.push(absolute);
        return 'granted';
      },
    });
  });
  await page.goto('/kiblat');
  const room = page.locator('.qibla-room');
  await expect(room).toHaveAttribute('data-mode', 'manual');
  await expect
    .poll(
      async () =>
        (await room.locator('canvas').count()) + (await room.locator('.qibla-fallback').count()),
    )
    .toBe(1);
  for (let i = 0; i < 4; i++)
    await page.getByRole('button', { name: 'Putar tampilan ke kiri', exact: true }).click();
  await expect(page.locator('.qibla-direction strong')).toHaveText('Tampilan sejajar');
  await room.focus();
  await room.press('ArrowRight');
  await expect(page.locator('.qibla-direction strong')).toContainText('Putar ke kiri');
  await page.getByRole('button', { name: 'Aktifkan sensor', exact: true }).click();
  await expect(room).toHaveAttribute('data-mode', 'sensor');
  await page.evaluate(() => {
    const event = new Event('deviceorientationabsolute');
    for (const [key, value] of Object.entries({ alpha: 64.9, beta: 90, gamma: 0, absolute: true }))
      Object.defineProperty(event, key, { value });
    window.dispatchEvent(event);
  });
  await expect(page.locator('.qibla-direction strong')).toHaveText('Perkiraan arah sejajar');
  expect(
    await page.evaluate(
      () => (window as unknown as { orientationRequests: boolean[] }).orientationRequests,
    ),
  ).toEqual([true]);
  expect(
    await page.evaluate(() => (window as unknown as { cameraRequested: boolean }).cameraRequested),
  ).toBe(false);
  await page.getByRole('button', { name: 'Jelajah manual', exact: true }).click();
  await page.evaluate(() =>
    Object.defineProperty(DeviceOrientationEvent, 'requestPermission', {
      configurable: true,
      value: async () => 'denied',
    }),
  );
  await page.getByRole('button', { name: 'Aktifkan sensor', exact: true }).click();
  await expect(room).toHaveAttribute('data-mode', 'manual');
  await expect(page.getByRole('alert').filter({ hasText: 'Izin sensor' })).toBeVisible();
});
