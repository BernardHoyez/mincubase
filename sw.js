const CACHE_NAME = 'mincubase-cache-v1';
const PRECACHE_ASSETS = ['./', './index.html', './manifest.json', './icon.svg'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE_ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    clients.claim(),
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))))
  ]));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const path = new URL(request.url).pathname;
  const isApp = request.mode === 'navigate' || PRECACHE_ASSETS.some((a) => path.endsWith(a.replace('./', '/')) && a !== './');
  if (isApp) {
    event.respondWith(fetch(request).then((r) => {
      const clone = r.clone();
      caches.open(CACHE_NAME).then((c) => c.put(request, clone));
      return r;
    }).catch(() => caches.match(request).then((m) => m || caches.match('./index.html'))));
    return;
  }
  event.respondWith(caches.match(request).then((c) => c || fetch(request)));
});
