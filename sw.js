/* MotoMart service worker: app shell cached for weak networks; photos cached as they load. */
const SHELL = 'motomart-shell-v3';
const IMG = 'motomart-img-v1';
const ASSETS = [
  './', './index.html', './manifest.webmanifest',
  './assets/css/app.css',
  './assets/js/data-locations.js', './assets/js/data-catalog.js', './assets/js/i18n.js', './assets/js/store.js',
  './assets/js/ui.js', './assets/js/app.js', './assets/js/listing.js', './assets/js/sell.js', './assets/js/account.js',
  './assets/icons/icon.svg', './assets/icons/icon-192.png', './assets/icons/icon-512.png'
];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(SHELL).then(c => c.addAll(ASSETS)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== SHELL && k !== IMG).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'images.unsplash.com') {
    // Cache-first for photos, so browsed listings still show offline.
    e.respondWith(caches.open(IMG).then(async c => {
      const hit = await c.match(req);
      if (hit) return hit;
      try { const res = await fetch(req); if (res.ok || res.type === 'opaque') c.put(req, res.clone()); return res; }
      catch (err) { return hit || Response.error(); }
    }));
    return;
  }
  if (url.origin === location.origin) {
    // Network-first for app files (fresh when online), cache fallback when offline.
    e.respondWith(fetch(req).then(res => { const copy = res.clone(); caches.open(SHELL).then(c => c.put(req, copy)); return res; })
      .catch(() => caches.match(req).then(r => r || caches.match('./index.html'))));
  }
});
