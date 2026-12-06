const CACHE_NAME = 'mincubase-cache-v4';
const SOUND_CACHE = 'mincubase-sons'; // banque .sf2 (4 morceaux, 32 Mo) : indépendante de la version de l'app, jamais purgée
const PRECACHE_ASSETS = ['./', './index.html', './manifest.json', './icon.svg',
  './vendor/spessasynth.js', './vendor/spessasynth_processor.min.js'];

self.addEventListener('install', (event) => {
  self.skipWaiting();
  event.waitUntil(caches.open(CACHE_NAME).then((c) => c.addAll(PRECACHE_ASSETS)));
});

self.addEventListener('activate', (event) => {
  event.waitUntil(Promise.all([
    clients.claim(),
    caches.keys().then((keys) => Promise.all(
      keys.filter((k) => k !== CACHE_NAME && k !== SOUND_CACHE).map((k) => caches.delete(k))))
  ]));
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== location.origin) return;
  const isApp = request.mode === 'navigate' ||
    PRECACHE_ASSETS.some((a) => a !== './' && url.pathname.endsWith(a.replace('./', '/')));
  if (isApp) { // network-first : jamais de page obsolète quand il y a du réseau
    event.respondWith(fetch(request).then((r) => {
      const clone = r.clone();
      caches.open(CACHE_NAME).then((c) => c.put(request, clone));
      return r;
    }).catch(() => caches.match(request).then((m) => m || caches.match('./index.html'))));
    return;
  }
  // cache-first : banque de sons et autres gros fichiers
  event.respondWith(caches.match(request).then((hit) => hit || fetch(request).then((r) => {
    if (r.ok && r.status === 200) { const clone = r.clone(); caches.open(SOUND_CACHE).then((c) => c.put(request, clone)); }
    return r;
  })));
});
