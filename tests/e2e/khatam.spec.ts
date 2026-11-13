import { test, expect, type Page } from '@playwright/test';
import { idsInRange, juzRanges } from '../../src/features/journey/khatam/progress';
import { cityCenter, canWalk } from '../../src/features/journey/khatam/exploration';

const readState = (page: Page) =>
  page.evaluate(() => JSON.parse(localStorage.getItem('sq:data:v1:guest') ?? '{}').khatam);
async function start(page: Page, play = true) {
  await page.goto('/perjalanan/khatam');
  await page.getByRole('button', { name: 'Mulai perjalanan', exact: true }).click();
  await expect(
    page.getByRole('link', { name: 'Lanjutkan membaca', exact: false }).first(),
  ).toBeVisible();
  if (play) await page.getByRole('button', { name: 'Mainkan karakter', exact: true }).click();
}

test('a controllable traveller explores unlocked cities, opens nearby stories and cannot award reading progress', async ({
  page,
}) => {
  await start(page);
  const canvas = page.locator('.khatam-world canvas');
  await expect
    .poll(() => page.locator('.khatam-world canvas, .khatam-map-fallback').count())
    .toBe(1);
  test.skip(
    (await page.locator('.khatam-map-fallback').count()) > 0,
    'This browser environment has no WebGL; the accessible fallback is covered separately.',
  );
  await expect(page.getByRole('button', { name: 'Lihat seluruh peta', exact: true })).toBeVisible();
  await expect(page.getByRole('group', { name: 'Kontrol jalan karakter' })).toBeVisible();
  await expect(page.locator('.khatam-position-pin')).toHaveCount(0);
  await canvas.focus();
  const before = await readState(page);
  await page.keyboard.down('KeyW');
  await page.waitForTimeout(1050);
  await page.keyboard.up('KeyW');
  const host = page.locator('.khatam-world-canvas');
  await expect
    .poll(async () => Number(await host.getAttribute('data-walker-z')))
    .toBeLessThan(cityCenter(0).z + 1);
  await expect(page.getByRole('button', { name: 'Kenali lokasi', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Kenali lokasi', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Taman Kisah Nabi Adam' })).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Taman Kisah Nabi Adam' })).toContainText(
    'Al-Baqarah',
  );
  await page.getByRole('button', { name: 'Tutup kisah lokasi' }).click();
  expect((await readState(page)).cycles[0].sessions).toEqual(before.cycles[0].sessions);
  await page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }).click();
  await page.getByRole('button', { name: 'Persinggahan 2:', exact: false }).click();
  await page.locator('.khatam-map-shell').scrollIntoViewIfNeeded();
  await expect(page.getByLabel('Lokasi saya: Juz 1', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Tujuan akhir: Ka’bah', { exact: true })).toBeVisible();
  await expect(page.locator('.khatam-sirah-card')).toContainText('Wilayah terkunci');
  await expect(page.getByRole('button', { name: 'Masuki wilayah', exact: true })).toHaveCount(0);
  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('sq:data:v1:guest')!));
  stored.khatam.cycles[0].sessions = [
    {
      id: 'completed-first-juz',
      at: new Date().toISOString(),
      source: 'manual',
      verses: idsInRange(1, juzRanges[0].to),
      activeSeconds: 0,
    },
  ];
  await page.evaluate(
    (state) => localStorage.setItem('sq:data:v1:guest', JSON.stringify(state)),
    stored,
  );
  await page.reload();
  await expect(page.locator('.khatam-map-heading')).toContainText('2 / 30 wilayah terbuka');
  await page.getByRole('button', { name: 'Persinggahan 2:', exact: false }).click();
  await page.getByRole('button', { name: 'Masuki wilayah', exact: true }).click();
  await expect(canvas).toBeInViewport();
  await expect.poll(() => host.getAttribute('data-city')).toBe('2');
  await expect(page.locator('.khatam-position-pin')).toHaveCount(0);
  await canvas.focus();
  await page.keyboard.down('ArrowRight');
  await page.waitForTimeout(500);
  await page.keyboard.up('ArrowRight');
  await page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }).click();
  await page.locator('.khatam-map-shell').scrollIntoViewIfNeeded();
  await expect(page.getByLabel('Lokasi saya: Juz 2', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Hapus sesi', exact: false }).click();
  await page.getByRole('button', { name: 'Ya, hapus sesi', exact: true }).click();
  await expect(page.locator('.khatam-map-heading')).toContainText('1 / 30 wilayah terbuka');
  await expect
    .poll(async () =>
      canWalk(
        {
          x: Number(await host.getAttribute('data-walker-x')),
          z: Number(await host.getAttribute('data-walker-z')),
        },
        1,
      ),
    )
    .toBe(true);
});

test('the overview runs from the current location on the left to the final Kaaba on the right', async ({
  page,
}) => {
  await start(page, false);
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    await page.locator('.khatam-map-shell').scrollIntoViewIfNeeded();
    await expect
      .poll(async () => {
        const current = await page.locator('.khatam-position-pin').boundingBox();
        const goal = await page.locator('.khatam-destination-pin').boundingBox();
        return current && goal ? goal.x + goal.width / 2 - current.x - current.width / 2 : 0;
      })
      .toBeGreaterThan(width === 1280 ? 200 : width * 0.35);
    await expect(page.getByLabel('Lokasi saya: Juz 1', { exact: true })).toBeInViewport({
      ratio: 1,
    });
    await expect(page.getByLabel('Tujuan akhir: Ka’bah', { exact: true })).toBeInViewport({
      ratio: 1,
    });
  }
});

test('dragging, scrolling and zooming keep the character centered while playing', async ({
  page,
  browserName,
  isMobile,
}) => {
  await start(page);
  const canvas = page.locator('.khatam-world canvas'),
    host = page.locator('.khatam-world-canvas');
  await expect(canvas).toBeInViewport();
  await expect(host).toHaveAttribute('data-character-screen-x', /^-?\d/);
  await expect(page.locator('.khatam-position-pin')).toHaveCount(0);
  const before = {
    x: await host.getAttribute('data-walker-x'),
    z: await host.getAttribute('data-walker-z'),
  };
  const rect = (await canvas.boundingBox())!;
  async function centered() {
    await expect
      .poll(async () => Math.abs(Number(await host.getAttribute('data-character-screen-x'))))
      .toBeLessThan(0.03);
    await expect
      .poll(async () => Math.abs(Number(await host.getAttribute('data-character-screen-y'))))
      .toBeLessThan(0.03);
  }
  for (const [dx, dy] of [
    [0.3, 0.12],
    [-0.38, -0.22],
  ]) {
    await page.mouse.move(rect.x + rect.width * 0.5, rect.y + rect.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width * (0.5 + dx), rect.y + rect.height * (0.5 + dy), {
      steps: 15,
    });
    await page.mouse.up();
    await centered();
  }
  if (browserName !== 'webkit' || !isMobile) await page.mouse.wheel(0, 500);
  await centered();
  if (browserName === 'chromium') {
    const cdp = await page.context().newCDPSession(page);
    const x = rect.x + rect.width * 0.5,
      y = rect.y + rect.height * 0.5;
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (let i = 1; i <= 10; i++)
      await cdp.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x: x + rect.width * 0.025 * i, y: y - rect.height * 0.01 * i }],
      });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await centered();
    await cdp.detach();
  }
  for (const name of ['Perbesar peta', 'Perkecil peta', 'Atur ulang peta']) {
    await page.getByRole('button', { name, exact: true }).click();
    await centered();
  }
  await expect(host).toHaveAttribute('data-walker-x', before.x!);
  await expect(host).toHaveAttribute('data-walker-z', before.z!);
  await canvas.focus();
  await page.keyboard.down('KeyD');
  await page.waitForTimeout(500);
  await page.keyboard.up('KeyD');
  await centered();
});

for (const fallback of [false, true])
  test(`playing fills the screen and Back keeps the same canvas and character${fallback ? ' when native fullscreen is denied' : ''}`, async ({
    page,
  }) => {
    if (fallback)
      await page.addInitScript(() =>
        Object.defineProperty(HTMLElement.prototype, 'requestFullscreen', {
          configurable: true,
          value: () => Promise.reject(new DOMException('Unavailable', 'NotSupportedError')),
        }),
      );
    await start(page, false);
    const canvas = page.locator('.khatam-world canvas'),
      host = page.locator('.khatam-world-canvas');
    await expect(canvas).toBeVisible();
    await page.evaluate(() => {
      (window as unknown as { __mapCanvas: Element | null }).__mapCanvas =
        document.querySelector('.khatam-world canvas');
    });
    await page.getByRole('button', { name: 'Mainkan karakter', exact: true }).click();
    const full = page.getByRole('dialog', { name: 'Jelajah khatam layar penuh', exact: true });
    await expect(full).toBeVisible();
    // Native fullscreen can resize Firefox to the actual screen rather than the emulated viewport.
    await expect
      .poll(() =>
        full.evaluate((element) => {
          const rect = element.getBoundingClientRect();
          return (
            rect.x === 0 &&
            rect.y === 0 &&
            Math.abs(rect.width - window.innerWidth) < 1 &&
            Math.abs(rect.height - window.innerHeight) < 1
          );
        }),
      )
      .toBe(true);
    await expect(
      page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }),
    ).toBeInViewport({ ratio: 1 });
    expect(await page.locator('.app-layout').evaluate((el) => (el as HTMLElement).inert)).toBe(
      true,
    );
    await canvas.focus();
    const before = Number(await host.getAttribute('data-walker-z'));
    await page.keyboard.down('KeyW');
    await page.waitForTimeout(650);
    await page.keyboard.up('KeyW');
    await expect
      .poll(async () => Number(await host.getAttribute('data-walker-z')))
      .toBeLessThan(before - 0.5);
    await page.waitForTimeout(200);
    const position = await host.getAttribute('data-walker-z');
    await page.getByRole('button', { name: 'Kembali dari layar penuh', exact: true }).click();
    await expect(full).toHaveCount(0);
    expect(await page.locator('.app-layout').evaluate((el) => (el as HTMLElement).inert)).toBe(
      false,
    );
    await expect(host).toHaveAttribute('data-walker-z', position!);
    expect(
      await page.evaluate(
        () =>
          document.querySelector('.khatam-world canvas') ===
          (window as unknown as { __mapCanvas: Element | null }).__mapCanvas,
      ),
    ).toBe(true);
    if (fallback) {
      await page.getByRole('button', { name: 'Mainkan karakter', exact: true }).click();
      await expect(full).toBeVisible();
      await page.keyboard.press('Escape');
      await expect(full).toHaveCount(0);
    }
  });

test('the local 3D journey has accessible stops, manual corrections and responsive layouts', async ({
  page,
}) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await start(page, false);
  await expect
    .poll(async () => await page.locator('.khatam-world canvas, .khatam-map-fallback').count())
    .toBe(1);
  await expect(
    page.getByRole('group', { name: 'Pilih persinggahan' }).getByRole('button'),
  ).toHaveCount(30);
  await page.getByRole('button', { name: 'Persinggahan 7:', exact: false }).click();
  await expect(page.locator('.khatam-sirah-card h2')).toHaveText('Hidangan Nabi Isa');
  await expect(page.locator('.khatam-sirah-card')).toContainText('Wilayah terkunci');
  for (const width of [320, 360, 430, 768, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    expect(
      await page.locator('.phone .content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
  }
  await page.getByRole('button', { name: 'Catat bacaan dari mushaf', exact: false }).click();
  const manual = page.locator('.khatam-manual');
  await manual.getByLabel('Ayat akhir', { exact: true }).fill('3');
  await manual.getByRole('button', { name: 'Simpan rentang bacaan', exact: true }).click();
  await expect(page.locator('.khatam-progress-card')).toContainText('3 dari 6.236 ayat');
  await manual.getByRole('button', { name: 'Simpan rentang bacaan', exact: true }).click();
  await expect(page.locator('.khatam-progress-card')).toContainText('3 dari 6.236 ayat');
  await expect(page.locator('.khatam-history-row')).toHaveCount(2);
  await page
    .locator('.khatam-history-row')
    .first()
    .getByRole('button', { name: 'Hapus sesi', exact: false })
    .click();
  await page.getByRole('button', { name: 'Ya, hapus sesi', exact: true }).click();
  await expect(page.locator('.khatam-progress-card')).toContainText('3 dari 6.236 ayat');
  await page.reload();
  await expect(page.locator('.khatam-history-row')).toHaveCount(1);
  expect(errors).toEqual([]);
});
