import { test, expect } from '@playwright/test';

test('phone layouts fit narrow Android screens, changing browser height and landscape', async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.clock.setFixedTime(new Date('2026-11-10T14:00:00Z'));
  for (const viewport of [
    { width: 320, height: 640 },
    { width: 360, height: 720 },
    { width: 393, height: 851 },
    { width: 412, height: 915 },
    { width: 430, height: 932 },
    { width: 800, height: 360 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto('/');
    const header = page.locator('.app-header');
    await expect(header).toHaveCSS('border-radius', '999px');
    const card = page.locator('.prayer-widget');
    await expect(card).toBeVisible();
    const headerBox = (await header.boundingBox())!;
    expect((await page.locator('.fresh-greeting').boundingBox())!.y).toBeGreaterThan(
      headerBox.y + headerBox.height,
    );
    expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.getByRole('link', { name: 'Buka jadwal salat', exact: true }).click();
    const handle = page.locator('.experience-handle');
    await expect(page.locator('.prayer-row')).toHaveCount(7);
    if (viewport.height > 600) {
      await expect(handle).toHaveAttribute('aria-expanded', 'false');
      expect((await card.boundingBox())!.y).toBeGreaterThan(headerBox.y + headerBox.height);
      expect((await handle.boundingBox())!.y).toBeLessThan(viewport.height - 80);
      await handle.click();
    }
    await expect(handle).toHaveAttribute('aria-expanded', 'true');
    await expect(page.locator('.experience-compact')).toHaveCSS('opacity', '1');
    const compact = (await page.locator('.experience-compact').boundingBox())!;
    expect(compact.y).toBeGreaterThan(
      (await header.boundingBox())!.y + (await header.boundingBox())!.height,
    );
    expect(compact.y + compact.height).toBeLessThan((await handle.boundingBox())!.y);
    expect(
      await page
        .locator('.experience-sheet-content')
        .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
    ).toBe(true);
    const rows = await page.locator('.prayer-row').evaluateAll((rows) =>
      rows.map((row) => {
        const elements = Array.from(row.children).map((child) => child.getBoundingClientRect());
        return {
          fits: elements.every((box, i) => !i || box.left >= elements[i - 1].right - 1),
          time: elements[2].left,
        };
      }),
    );
    expect(rows.every((row) => row.fits)).toBe(true);
    expect(
      Math.max(...rows.map((row) => row.time)) - Math.min(...rows.map((row) => row.time)),
    ).toBeLessThan(1);
    await page.locator('.prayer-row').last().scrollIntoViewIfNeeded();
    const last = (await page.locator('.prayer-row').last().boundingBox())!;
    const nav = page.getByRole('navigation', { name: 'Navigasi utama', exact: true });
    const navTop = (await nav.isVisible()) ? (await nav.boundingBox())!.y : viewport.height;
    expect(last.y + last.height).toBeLessThanOrEqual(navTop + 1);
    await page.setViewportSize({ ...viewport, height: viewport.height + 64 });
    expect(await page.locator('.scroll').evaluate((el) => el.scrollTop)).toBe(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
  }
});
