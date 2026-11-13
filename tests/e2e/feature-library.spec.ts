import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
test('all features have icons and editable ordered home shortcuts persist', async ({ page }) => {
  await page.goto('/');
  const dock = page.locator('.service-dock');
  await expect(dock.getByRole('link', { name: 'Lihat semua', exact: true })).toHaveAttribute(
    'href',
    '/fitur',
  );
  await expect(dock.locator('.all-features-icon')).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  const colors = await dock
    .locator('.all-features-icon circle')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('fill')));
  expect(colors[0]).toBe(colors[3]);
  expect(colors[1]).toBe(colors[2]);
  expect(colors[0]).not.toBe(colors[1]);
  await dock.getByRole('link', { name: 'Lihat semua', exact: true }).click();
  await expect(page.locator('.feature-library-item')).toHaveCount(19);
  await expect(page.locator('.feature-library-item').first()).toHaveCSS('border-top-width', '0px');
  await expect(page.locator('.feature-library-item').first()).toHaveCSS(
    'background-color',
    'rgba(0, 0, 0, 0)',
  );
  await expect
    .poll(() =>
      page
        .locator('.feature-library-item>img')
        .evaluateAll((nodes) =>
          nodes.every(
            (node) =>
              (node as HTMLImageElement).complete && (node as HTMLImageElement).naturalWidth > 0,
          ),
        ),
    )
    .toBe(true);
  for (const width of [320, 430, 1440]) {
    await page.setViewportSize({ width, height: 932 });
    expect(
      await page
        .locator('.feature-library')
        .evaluate((node) => node.scrollWidth <= node.clientWidth + 1),
    ).toBe(true);
    const a11y = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21aa'])
      .analyze();
    expect(a11y.violations.map((v) => v.id)).toEqual([]);
    await page.screenshot({ path: `artifacts/preview/all-features-${width}.png`, fullPage: true });
  }
  await page.getByRole('button', { name: 'Atur beranda', exact: true }).click();
  await page.getByRole('button', { name: 'Hapus Kiblat dari beranda', exact: true }).click();
  await page
    .getByRole('checkbox', { name: 'Tampilkan Doa & dzikir di beranda', exact: true })
    .check();
  await page.getByRole('button', { name: 'Geser Doa & dzikir ke kiri', exact: true }).click();
  await page.getByRole('button', { name: 'Simpan', exact: true }).click();
  await page.goto('/');
  await expect(dock.locator('.quick-action>span')).toHaveText([
    'Al-Qur’an',
    'Doa & dzikir',
    'Salat',
    'Lihat semua',
  ]);
  await page.reload();
  await expect(dock.locator('.quick-action>span')).toHaveText([
    'Al-Qur’an',
    'Doa & dzikir',
    'Salat',
    'Lihat semua',
  ]);
  await dock.getByRole('link', { name: 'Doa & dzikir', exact: true }).click();
  await expect(page.locator('.dua-card')).toHaveCount(227);
});
