const CACHE = 'sahabat-quran-v1';
function quranNavigationKey(url) {
  if (!/^\/quran\/(?:[1-9]|[1-9]\d|10\d|11[0-4])\/?$/.test(url.pathname)) return null;
  const seen = new Set();
  for (const [key, value] of url.searchParams) {
    if (seen.has(key)) return null;
    seen.add(key);
    if (key === 'khatam' && value === '1') continue;
    if (key === 'ayat' && /^\d{1,3}$/.test(value) && Number(value) >= 1 && Number(value) <= 286)
      continue;
    if (key === 'bagian' && /^\d{1,2}$/.test(value)) continue;
    return null;
  }
  return new URL(url.pathname, url.origin).href;
}
async function store(request, response) {
  const cache = await caches.open(CACHE);
  await cache.put(request, response.clone());
  return response;
}
async function installShell() {
  const cache = await caches.open(CACHE);
  await cache.addAll([
    '/',
    '/offline.html',
    '/icon.svg',
    '/icons/brand-192.png',
    '/assets/brand-motion.png',
    '/data/surahs.json',
    '/data/surah-1.json',
    '/data/surah-18.json',
  ]);
  const html = await (await cache.match('/')).text();
  const assets = [...html.matchAll(/(?:src|href)="([^\"]+)"/g)]
    .map((match) => match[1].replaceAll('&amp;', '&'))
    .filter((url) => url.startsWith('/_next/static/'));
  await cache.addAll([...new Set(assets)]);
}
self.addEventListener('install', (event) => {
  event.waitUntil(installShell());
  self.skipWaiting();
});
self.addEventListener('activate', (event) => {
  event.waitUntil(
    Promise.all([
      caches
        .keys()
        .then((keys) =>
          Promise.all(
            keys
              .filter((key) => key.startsWith('sahabat-quran-') && key !== CACHE)
              .map((key) => caches.delete(key)),
          ),
        ),
      self.clients.claim(),
    ]),
  );
});
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    (async () => {
      const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
      const client = windows.find((window) => new URL(window.url).origin === self.location.origin);
      if (client) {
        await client.navigate('/salat');
        await client.focus();
      } else await self.clients.openWindow('/salat');
    })(),
  );
});
self.addEventListener('fetch', (event) => {
  const request = event.request,
    url = new URL(request.url);
  if (
    request.method !== 'GET' ||
    url.origin !== self.location.origin ||
    request.headers.has('range')
  )
    return;
  if (
    url.pathname.startsWith('/akun') ||
    url.searchParams.has('code') ||
    url.searchParams.has('token_hash')
  )
    return;
  if (request.mode === 'navigate') {
    const publicKey = quranNavigationKey(url);
    event.respondWith(
      fetch(request)
        .then((response) =>
          response.ok && (!url.search || publicKey)
            ? store(publicKey || request, response)
            : response,
        )
        .catch(
          async () =>
            (await caches.match(request)) ||
            (publicKey && (await caches.match(publicKey))) ||
            (await caches.match('/offline.html')),
        ),
    );
    return;
  }
  // Quran is public; personal, group, Auth, and RSC requests are never cached.
  if (/^\/api\/quran(?:\/\d+(?:\/tafsir)?)?$/.test(url.pathname)) {
    event.respondWith(
      fetch(request)
        .then((response) => (response.ok ? store(request, response) : response))
        .catch(() => caches.match(request)),
    );
    return;
  }
  if (
    (url.pathname === '/_next/image' &&
      url.searchParams.get('url') === '/assets/prayer-mosque.png') ||
    ['/assets/', '/data/', '/icons/', '/_next/static/'].some((prefix) =>
      url.pathname.startsWith(prefix),
    )
  ) {
    event.respondWith(
      caches
        .match(request)
        .then(
          (cached) =>
            cached ||
            fetch(request).then((response) => (response.ok ? store(request, response) : response)),
        ),
    );
  }
});
