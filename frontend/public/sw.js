const SHELL_CACHE = 'repreaper-shell-v2';
const ASSETS_CACHE = 'repreaper-assets-v2';
const VALID_CACHES = new Set([SHELL_CACHE, ASSETS_CACHE]);
const SHELL_URLS = ['/', '/index.html', '/manifest.webmanifest', '/favicon.png'];
const MAX_ASSET_ENTRIES = 80;

async function trimCache(cacheName, maxEntries) {
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.length - maxEntries;
    await Promise.all(keys.slice(0, excess).map((req) => cache.delete(req)));
  } catch {
    // Ignore cache trim errors
  }
}

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      .then((cache) => cache.addAll(SHELL_URLS))
      .catch(() => {})
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((keys) =>
        Promise.all(
          keys.filter((key) => !VALID_CACHES.has(key)).map((key) => caches.delete(key))
        )
      )
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return;

  // Cache-first for Vite content-hashed assets with bounded cache size
  if (url.pathname.startsWith('/assets/')) {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request).then((response) => {
          if (response && response.ok) {
            const copy = response.clone();
            caches
              .open(ASSETS_CACHE)
              .then((cache) => cache.put(request, copy))
              .then(() => trimCache(ASSETS_CACHE, MAX_ASSET_ENTRIES))
              .catch(() => {});
          }
          return response;
        });
      })
    );
    return;
  }

  // Network-first with cached app-shell fallback (network errors only, not 5xx) for SPA navigations
  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response && response.ok) {
            const copyForIndex = response.clone();
            const copyForRoot = response.clone();
            caches
              .open(SHELL_CACHE)
              .then((cache) =>
                Promise.all([
                  cache.put('/index.html', copyForIndex),
                  cache.put('/', copyForRoot),
                ])
              )
              .catch(() => {});
          }
          return response;
        })
        .catch(() => caches.match('/index.html').then((cached) => cached || caches.match('/')))
    );
  }
});
