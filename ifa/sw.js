/* Network first, cached copy when offline. Only touches this app's own cache. */
const C = 'ewe-ifa-v1', FILES = ['./', 'index.html', 'data.js', 'app.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(C).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || !/^https?:/.test(e.request.url)) return;
  e.respondWith(fetch(e.request).then(r => { if (r.ok) { const k = r.clone(); caches.open(C).then(c => c.put(e.request, k)); } return r; })
    .catch(() => caches.open(C).then(async c => await c.match(e.request) || (e.request.mode === 'navigate' && await c.match('index.html')) || Response.error())));
});
