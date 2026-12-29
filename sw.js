// Offline cache: network first, fall back to cache.
// Bump CACHE when you want to force a clean cache.
const CACHE = 'arcadekast-v25';
const FILES = ['./', 'index.html', 'pong.html', 'airhockey.html', 'slangen.html', 'doolhof.html', 'sterren.html', 'golf.html', 'code.html', 'flash.html', 'net.js', 'manifest.webmanifest', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-maskable-192.png', 'icons/icon-maskable-512.png', 'icons/apple-touch-icon.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(keys => Promise.all(keys.filter(k => k !== CACHE).map(k => caches.delete(k)))));
  self.clients.claim();
});

self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  // online play talks to the database directly (live stream, never cached)
  if (/firebasedatabase\.app|firebaseio\.com/.test(e.request.url) || e.request.headers.get('accept') === 'text/event-stream') return;
  e.respondWith(
    fetch(e.request)
      .then(res => {
        const copy = res.clone();
        caches.open(CACHE).then(c => c.put(e.request, copy));
        return res;
      })
      .catch(() => caches.match(e.request))
  );
});
