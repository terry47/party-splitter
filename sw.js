// Bump this name whenever the cached application assets change.
const CACHE_NAME = 'party-splitter-static-v4';
const CACHE_PREFIX = 'party-splitter-static-';
const ASSETS = ['./', './index.html', './manifest.json', './icon-192.png', './icon-512.png'];
const ASSET_URLS = ASSETS.map(path => new URL(path, self.registration.scope).href);
const APP_ROOT = new URL('./', self.registration.scope);
const APP_INDEX = new URL('./index.html', self.registration.scope);

self.addEventListener('install', event => {
  const requests = ASSETS.map(path => new Request(new URL(path, self.registration.scope), { cache: 'reload' }));
  event.waitUntil(caches.open(CACHE_NAME).then(cache => cache.addAll(requests)));
});

self.addEventListener('activate', event => {
  event.waitUntil((async () => {
    const names = await caches.keys();
    await Promise.all(names.filter(name => name.startsWith(CACHE_PREFIX) && name !== CACHE_NAME)
      .map(name => caches.delete(name)));
    await self.clients.claim();
  })());
});

self.addEventListener('message', event => {
  if (event.data === 'SKIP_WAITING') self.skipWaiting();
});

self.addEventListener('fetch', event => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== APP_ROOT.origin) return;
  const isAppPage = event.request.mode === 'navigate' &&
    (url.pathname === APP_ROOT.pathname || url.pathname === APP_INDEX.pathname);
  const assetUrl = new URL(url.pathname, url.origin).href;
  if (!isAppPage && !ASSET_URLS.includes(assetUrl)) return;
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(isAppPage ? APP_INDEX.href : assetUrl);
    return cached || fetch(event.request);
  })());
});
