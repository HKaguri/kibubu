/* Kibubu offline shell. Change VERSION on every release so phones get the "new revamped update" banner. */
const VERSION = 'kibubu-6.0';
const SHELL = ['./', 'index.html', 'sync.js', 'xlsxfill.js', 'workbook.json', 'jszip.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'config.js'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(SHELL)).then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'kibubu-fonts' && k !== 'kibubu-user').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => { if (e.data === 'skip') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('kibubu-fonts').then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  if (url.origin !== location.origin) return;                       // Microsoft sign-in and OneDrive go straight to the network
  if (req.mode === 'navigate') { e.respondWith(caches.match('index.html').then(r => r || fetch(req))); return; }
  if (url.pathname.endsWith('/config.js')) {                          // settings: newest copy when online
    e.respondWith(fetch(req).then(r => { const cp = r.clone(); caches.open(VERSION).then(c => c.put('config.js', cp)); return r; }).catch(() => caches.match('config.js')));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});
