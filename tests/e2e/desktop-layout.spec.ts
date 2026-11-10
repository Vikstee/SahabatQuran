import { test, expect } from '@playwright/test';

test('desktop windows keep the header clear, cards proportional and schedule beside the scene', async ({
  page,
}) => {
  test.setTimeout(120000);
  for (const viewport of [
    { width: 1024, height: 768 },
    { width: 1280, height: 800 },
    { width: 1440, height: 900 },
    { width: 1536, height: 729 },
    { width: 1920, height: 1080 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const card = page.locator('.prayer-widget');
    await expect(card).toBeVisible();
    const header = (await page.locator('.app-header').boundingBox())!;
    const greeting = (await page.locator('.fresh-greeting').boundingBox())!;
    const box = (await card.boundingBox())!;
    expect(box.y).toBeGreaterThan(header.y + header.height);
    expect(greeting.y).toBeGreaterThan(header.y + header.height);
    expect(box.width).toBeLessThanOrEqual(660);
    const layout = (await page.locator('.app-layout').boundingBox())!,
      main = (await page.locator('.phone').boundingBox())!;
    expect(main.x + main.width).toBeCloseTo(layout.x + layout.width, 0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.goto('/salat');
    await expect(page.locator('.prayer-row')).toHaveCount(7);
    if (viewport.width >= 1200) {
      await expect(page.locator('.experience-handle')).toBeHidden();
      const hero = (await page.locator('.experience-hero').boundingBox())!,
        sheet = (await page.locator('.experience-sheet').boundingBox())!;
      expect(sheet.x).toBeGreaterThan(hero.x + hero.width);
      expect(sheet.y).toBeCloseTo(hero.y, 0);
      await page.locator('.experience-sheet-content').evaluate((el) => el.scrollBy(0, 500));
      await expect(page.locator('.experience-card')).toHaveCSS('opacity', '1');
      await expect(page.locator('.experience-card')).not.toHaveAttribute('inert', '');
    }
  }
  await page.setViewportSize({ width: 430, height: 932 });
  await expect(page.locator('.experience-handle')).toBeVisible();
  await page.locator('.experience-handle').click();
  await expect(page.locator('.experience-compact')).toHaveCSS('opacity', '1');
});
