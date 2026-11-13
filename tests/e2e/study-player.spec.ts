import { test, expect, type Page } from '@playwright/test';

async function mockPlayer(page: Page, stallFirstHost = false) {
  await page.route(/https:\/\/www\.youtube(?:-nocookie)?\.com\/embed\//, (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><html lang="en"><title>YouTube</title><main><h1>Video</h1></main></html>',
    }),
  );
  await page.route('https://www.youtube.com/iframe_api', (route) =>
    route.fulfill({
      contentType: 'application/javascript',
      body: `window.YT = { Player: function(frame, options) {
      this.destroy = () => frame.remove();
      this.playVideo = () => { frame.dataset.playRequested = 'true'; };
      if (!${stallFirstHost} || new URL(frame.src).hostname === 'www.youtube.com')
        queueMicrotask(() => options.events.onReady({ target: this }));
    }}; window.onYouTubeIframeAPIReady?.();`,
    }),
  );
}

test('home shows a horizontal video rail beneath the learning link and opens the selected video', async ({
  page,
}) => {
  await page.goto('/', { waitUntil: 'domcontentloaded' });
  const rail = page.getByRole('region', { name: 'Video kajian pilihan' });
  await expect(rail.locator('.study-video-card')).toHaveCount(8);
  await rail.scrollIntoViewIfNeeded();
  const learningLink = await page.locator('.community-line[href="/kajian"]').boundingBox();
  const bounds = await rail.boundingBox();
  expect(bounds!.y).toBeGreaterThanOrEqual(learningLink!.y + learningLink!.height);
  expect(await rail.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  await rail.locator('.study-video-card').last().scrollIntoViewIfNeeded();
  expect(await rail.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0);
  expect(
    await page.locator('.content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
  await rail.locator('.study-video-card').last().click();
  await expect(page).toHaveURL(/\/kajian\/bencana$/);
  await expect(page.locator('.study-player-preview img')).toHaveAttribute(
    'src',
    '/assets/kajian/bencana.jpg',
  );
});

test('local poster stays visible until the YouTube player confirms readiness after a user click', async ({
  page,
}) => {
  await mockPlayer(page);
  await page.goto('/kajian/al-fatihah', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.study-player-preview img')).toBeVisible();
  await expect(page.locator('.study-player iframe')).toHaveCount(0);
  await page.getByRole('button', { name: /^Putar video:/ }).click();
  await expect(page.locator('.study-player')).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('.study-player iframe')).toHaveAttribute('data-play-requested', 'true');
  await expect(page.locator('.study-player iframe')).toBeVisible();
  await expect(page.locator('.study-player-preview')).toHaveCount(0);
  await page.locator('.study-related .study-video-card').first().click();
  await expect(page.locator('.study-player iframe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: /^Putar video:/ })).toBeVisible();
});

test('a stalled embed keeps its poster, offers recovery and retries with the other YouTube host', async ({
  page,
}) => {
  await mockPlayer(page, true);
  await page.goto('/kajian/al-fatihah', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: /^Putar video:/ })).toBeVisible();
  await page.clock.install();
  await page.getByRole('button', { name: /^Putar video:/ }).click();
  await expect(page.locator('.study-player')).toHaveAttribute('data-status', 'loading');
  await page.waitForFunction(() => !!(window as Window & { YT?: unknown }).YT);
  await page.clock.fastForward(19000);
  await expect(
    page.getByRole('alert').filter({ hasText: 'Video belum dapat dimuat.' }),
  ).toBeVisible();
  await expect(page.locator('.study-player-preview img')).toBeVisible();
  await expect(page.locator('.study-player iframe')).toHaveCount(0);
  await expect(page.getByRole('link', { name: 'Buka di YouTube', exact: true })).toHaveAttribute(
    'href',
    'https://www.youtube.com/watch?v=5fR678yx9DA',
  );
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(page.locator('.study-player')).toHaveAttribute('data-status', 'ready');
  await expect(page.locator('.study-player iframe')).toHaveAttribute(
    'src',
    /^https:\/\/www\.youtube\.com\/embed\//,
  );
});

test('a blocked player script preserves the preview and a later retry can load successfully', async ({
  page,
}) => {
  await mockPlayer(page);
  let blocked = true;
  await page.route('https://www.youtube.com/iframe_api', async (route) => {
    if (blocked) {
      blocked = false;
      await route.abort('failed');
    } else await route.fallback();
  });
  await page.goto('/kajian/al-fatihah', { waitUntil: 'domcontentloaded' });
  await page.getByRole('button', { name: /^Putar video:/ }).click();
  await expect(page.locator('.study-player')).toHaveAttribute('data-status', 'error');
  await expect(page.locator('.study-player-preview img')).toBeVisible();
  await page.getByRole('button', { name: 'Coba lagi', exact: true }).click();
  await expect(page.locator('.study-player')).toHaveAttribute('data-status', 'ready');
});
