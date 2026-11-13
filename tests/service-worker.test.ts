import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

test('offline khatam links use only public Quran templates and reject unrelated or private query strings', () => {
  const worker = readFileSync('public/sw.js', 'utf8');
  const context = { URL, self: { addEventListener() {} } };
  runInNewContext(worker, context);
  const key = (path: string) =>
    runInNewContext(
      `quranNavigationKey(new URL(${JSON.stringify(path)}, 'https://local.test'))`,
      context,
    );
  assert.equal(key('/quran/2?ayat=282&bagian=4&khatam=1'), 'https://local.test/quran/2');
  assert.equal(key('/quran/114?ayat=6'), 'https://local.test/quran/114');
  for (const path of [
    '/akun?code=private',
    '/quran/2?token_hash=secret',
    '/quran/2?_rsc=abc',
    '/quran/2?unknown=1',
    '/quran/2?ayat=1&ayat=2',
    '/quran/115?ayat=1',
    '/quran/1?ayat=0',
    '/quran/1?khatam=0',
  ])
    assert.equal(key(path), null, path);
});

test('video byte ranges bypass the offline cache instead of attempting to cache partial responses', async () => {
  const handlers: Record<string, (event: unknown) => void> = {};
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    URL,
    self: {
      location: { origin: 'https://local.test' },
      addEventListener(name: string, handler: (event: unknown) => void) {
        handlers[name] = handler;
      },
    },
    caches: { match: async () => ({ status: 200 }) },
  });
  let response: Promise<unknown> | undefined;
  const event = (range: boolean) => ({
    request: {
      method: 'GET',
      url: 'https://local.test/assets/dua-clips/sleep.mp4',
      mode: 'cors',
      headers: { has: (name: string) => name === 'range' && range },
    },
    respondWith(value: Promise<unknown>) {
      response = value;
    },
  });
  handlers.fetch(event(true));
  assert.equal(response, undefined);
  handlers.fetch(event(false));
  assert.ok(response);
  await response;
});
