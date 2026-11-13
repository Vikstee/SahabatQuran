import { test, expect } from '@playwright/test';

test('loading forms the original logo smoothly and respects reduced motion', async ({ page }) => {
  let release!: () => void;
  const gate = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('**/api/quran/112', async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto('/quran/112');
  const mark = page.locator('.module-loading .brand-loading-mark').first();
  await expect(mark).toBeVisible();
  await expect(mark.locator('image')).toHaveAttribute('href', '/assets/brand-motion.png');
  for (const time of [0, 900, 2200]) {
    await mark.evaluate((node, time) => {
      for (const animation of node.getAnimations({ subtree: true })) {
        animation.pause();
        animation.currentTime = time;
      }
    }, time);
    if (time === 0)
      await expect(mark.locator('.brand-draw-page-left')).toHaveCSS('stroke-dashoffset', '1px');
    if (time === 2200) await expect(mark.locator('.brand-draw-finish')).toHaveCSS('opacity', '1');
    await page.screenshot({ path: `artifacts/preview/brand-loading-${time}.png` });
  }
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(mark.locator('.brand-draw-finish')).toHaveCSS('opacity', '1');
  await expect(mark).toHaveCSS('animation-name', 'none');
  release();
  await expect(page.locator('.reader-heading')).toBeVisible();
  await expect(page.locator('.module-loading:visible')).toHaveCount(0);
});
