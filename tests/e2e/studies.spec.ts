import { test, expect, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

try {
  process.loadEnvFile('.env.local');
} catch {
  // Environments without Supabase still run catalog and responsive checks.
}
const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const videoId = 'SPnDXQg1ZUQ';
const user = {
  id: '8310a829-e94f-42b0-b0e4-16661fc64363',
  aud: 'authenticated',
  role: 'authenticated',
  email: 'kajian-ui@example.invalid',
  app_metadata: { provider: 'email', providers: ['email'] },
  user_metadata: { name: 'Penguji Kajian' },
  created_at: '2026-01-01T00:00:00Z',
};

type Comment = {
  id: string;
  video_id: string;
  user_id: string;
  display_name: string;
  body: string;
  created_at: string;
};

async function mockComments(page: Page, signedIn = false) {
  let comments: Comment[] = [];
  await page.route('https://www.youtube-nocookie.com/embed/**', (route) =>
    route.fulfill({
      contentType: 'text/html',
      body: '<!doctype html><title>YouTube player</title>',
    }),
  );
  if (!supabaseUrl) return;
  const project = new URL(supabaseUrl).hostname.split('.')[0];
  const payload = Buffer.from(
    JSON.stringify({
      sub: user.id,
      aud: 'authenticated',
      exp: Math.floor(Date.now() / 1000) + 3600,
    }),
  ).toString('base64url');
  const session = {
    access_token: `e30.${payload}.test-signature`,
    refresh_token: 'ui-test-refresh-token',
    expires_in: 3600,
    expires_at: Math.floor(Date.now() / 1000) + 3600,
    token_type: 'bearer',
    user,
  };
  if (signedIn)
    await page.addInitScript(
      ({ key, session }) => localStorage.setItem(key, JSON.stringify(session)),
      { key: `sb-${project}-auth-token`, session },
    );
  // No test credentials or comment writes reach the real service.
  await page.route(`${supabaseUrl}/**`, async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.startsWith('/auth/')) {
      await route.fulfill({ json: url.pathname.endsWith('/user') ? user : session });
      return;
    }
    if (url.pathname !== '/rest/v1/kajian_comments') {
      await route.fulfill({ json: [] });
      return;
    }
    if (request.method() === 'POST') {
      const comment = {
        ...request.postDataJSON(),
        id: 'b15762bc-adc2-4ac8-989b-66f4c960b4aa',
        created_at: new Date().toISOString(),
      } as Comment;
      comments.unshift(comment);
      await route.fulfill({ status: 201, json: comment });
    } else if (request.method() === 'DELETE') {
      const id = url.searchParams.get('id')?.replace(/^eq\./, '');
      comments = comments.filter((comment) => comment.id !== id);
      await route.fulfill({ json: [{ id }] });
    } else {
      await route.fulfill({
        json: comments.filter((comment) => comment.video_id === videoId),
        headers: {
          'content-range': comments.length ? `0-${comments.length - 1}/${comments.length}` : '*/0',
        },
      });
    }
  });
}

test('kajian search, theme filters and watch page stay connected to the real video source', async ({
  page,
}) => {
  await mockComments(page);
  await page.goto('/kajian', { waitUntil: 'domcontentloaded' });
  await expect(page.locator('.study-video-card')).toHaveCount(8);
  await page.getByRole('searchbox', { name: 'Cari video kajian' }).fill('Ar-Rahman');
  await expect(page.locator('.study-video-card')).toHaveCount(1);
  await page.getByRole('button', { name: 'Semesta', exact: true }).click();
  await expect(page.getByText('Belum ada video yang cocok.')).toBeVisible();
  await page.getByRole('button', { name: 'Lihat semua kajian', exact: true }).click();
  await expect(page.locator('.study-video-card')).toHaveCount(8);
  await page.locator('.study-video-card').first().click();
  await expect(page.locator('.study-player-preview img')).toBeVisible();
  await expect(page.locator('.study-player iframe')).toHaveCount(0);
  await page.getByRole('button', { name: /^Putar video:/ }).click();
  await expect(page.locator('.study-player iframe')).toHaveAttribute(
    'src',
    /youtube-nocookie\.com\/embed\/SPnDXQg1ZUQ\?/,
  );
  const embed = new URL((await page.locator('.study-player iframe').getAttribute('src')) as string);
  expect(embed.searchParams.get('enablejsapi')).toBe('1');
  expect(embed.searchParams.get('origin')).toBe(new URL(page.url()).origin);
  await expect(page.locator('.study-player iframe')).toHaveAttribute('allowfullscreen', '');
  await page.getByText('Tentang video', { exact: true }).click();
  await expect(page.getByRole('link', { name: 'Lihat video asli' })).toHaveAttribute(
    'href',
    `https://www.youtube.com/watch?v=${videoId}`,
  );
  await expect(page.getByRole('textbox', { name: 'Tambahkan komentar' })).toBeDisabled();
  await expect(page.getByRole('link', { name: 'Masuk untuk berkomentar' })).toHaveAttribute(
    'href',
    '/akun',
  );
  await expect(page.locator('.study-related .study-video-card')).toHaveCount(7);
});

test('signed-in comments persist after reload and can be removed by their author', async ({
  page,
}) => {
  test.skip(!supabaseUrl, 'Supabase public URL is required to exercise the signed-in UI.');
  await mockComments(page, true);
  await page.goto('/kajian/tafsir-ilmi', { waitUntil: 'domcontentloaded' });
  const composer = page.getByRole('textbox', { name: 'Tambahkan komentar' });
  await expect(composer).toBeEnabled();
  await expect(page.getByRole('button', { name: 'Kirim komentar' })).toBeDisabled();
  await composer.fill('Belajar membaca tanda kebesaran Allah dari alam.');
  await page.getByRole('button', { name: 'Kirim komentar' }).click();
  await expect(page.locator('.study-comment')).toContainText('Penguji Kajian');
  await expect(page.locator('.study-comment')).toContainText(
    'Belajar membaca tanda kebesaran Allah dari alam.',
  );
  await expect(composer).toHaveValue('');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.locator('.study-comment')).toHaveCount(1);
  await page.getByRole('button', { name: 'Hapus komentar saya' }).click();
  await expect(page.locator('.study-comment')).toHaveCount(0);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await expect(page.getByText('Jadilah yang pertama berbagi hikmah.')).toBeVisible();
});

test('learning and kajian layouts fit narrow and desktop screens with accessible contrast', async ({
  page,
}) => {
  await mockComments(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const width of [320, 430, 1280]) {
    await page.setViewportSize({ width, height: 932 });
    for (const route of ['/perjalanan/keteguhan', '/kajian', '/kajian/tafsir-ilmi']) {
      await page.goto(route, { waitUntil: 'domcontentloaded' });
      await expect(page.locator('.course-detail, .study-browse, .study-watch')).toBeVisible();
      expect(
        await page.locator('.content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
      ).toBe(true);
      const audit = await new AxeBuilder({ page })
        .include('.content')
        .include('.bottom-nav')
        .exclude('.study-player iframe')
        .disableRules(['region'])
        .analyze();
      expect(audit.violations, `${route} at ${width}px`).toEqual([]);
    }
  }
});
