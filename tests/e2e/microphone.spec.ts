import { test, expect, chromium } from '@playwright/test';

test('the app allows its own microphone and browser audio capture succeeds', async ({
  page,
  browserName,
}) => {
  const response = await page.goto('/quran/1');
  expect(response?.headers()['permissions-policy']).toContain('microphone=(self)');
  expect(response?.headers()['permissions-policy']).not.toContain('microphone=()');
  if (browserName !== 'chromium') return;
  const browser = await chromium.launch({
    channel: 'msedge',
    args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'],
  });
  try {
    const context = await browser.newContext({ permissions: ['microphone'] });
    const capture = await context.newPage();
    await capture.goto(page.url());
    const state = await capture.evaluate(async () => {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const track = stream.getAudioTracks()[0];
      const active = { stream: stream.active, track: track.readyState, kind: track.kind };
      stream.getTracks().forEach((item) => item.stop());
      return { ...active, afterStop: track.readyState };
    });
    expect(state).toEqual({ stream: true, track: 'live', kind: 'audio', afterStop: 'ended' });
  } finally {
    await browser.close();
  }
});
