// Pocket Clash service worker: offline play (vs computer / pass & play).
var CACHE = 'pocket-clash-v1';
var FILES = ['./', 'index.html', 'css/style.css', 'js/audio.js', 'js/render.js', 'js/net.js', 'js/game.js',
  '../shared/physics.js', '../shared/rules.js', '../shared/ai.js', 'manifest.webmanifest', 'icon.svg'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(CACHE).then(function (c) { return c.addAll(FILES); })); self.skipWaiting(); });
self.addEventListener('activate', function (e) {
  e.waitUntil(caches.keys().then(function (ks) { return Promise.all(ks.filter(function (k) { return k !== CACHE; }).map(function (k) { return caches.delete(k); })); }));
  self.clients.claim();
});
// network first, cache fallback (so updates arrive immediately when online)
self.addEventListener('fetch', function (e) {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then(function (r) {
    var copy = r.clone(); caches.open(CACHE).then(function (c) { c.put(e.request, copy); }); return r;
  }).catch(function () { return caches.match(e.request); }));
});
