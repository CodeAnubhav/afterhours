// Keeps the site's own files on the phone, so a return visit asks our server for almost nothing.
// The page itself always comes fresh, and the build renames this cache on every change.
const NAME = 'ah-files-VERSION', MINE = /^\/(v|img|fonts)\//;
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith('ah-files-') && n !== NAME).map(n => caches.delete(n)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || !MINE.test(u.pathname)) return;
  e.respondWith(caches.open(NAME).then(async c => await c.match(e.request) || fetch(e.request).then(r => { if (r.ok) c.put(e.request, r.clone()); return r; })));
});
