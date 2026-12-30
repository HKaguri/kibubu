/* Kibubu offline shell. Change VERSION on every release so phones get the "new revamped update" banner. */
const VERSION = 'kibubu-38.2';
const SHELL = ['./', 'index.html', 'sync.js', 'features.js', 'assistant.js', 'calc.js', 'shop.js', 'money.js', 'desk.js', 'journal.js', 'habits.js', 'simple.js', 'year.js', 'looks.css', 'meals.json', 'hist.json', 'xlsxfill.js', 'workbook.json', 'jszip.min.js', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'config.js', 'badge-96.png', 'notif-reminder.jpg', 'notif-entry.jpg', 'notif-morning.jpg', 'notif-evening.jpg'];
const fillShell = () => caches.open(VERSION).then(c => c.addAll(SHELL.map(u => new Request(u, { cache: 'reload' }))));
self.addEventListener('install', e => {
  // 29.7: always fetch fresh copies (never the phone's HTTP cache), so a new version can't be stored with old files
  e.waitUntil(fillShell().then(() => { if (!self.registration.active) return self.skipWaiting(); }));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== VERSION && k !== 'kibubu-fonts' && k !== 'kibubu-user').map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('message', e => {
  if (e.data === 'skip') self.skipWaiting();
  if (e.data === 'version' && e.ports[0]) e.ports[0].postMessage(VERSION);
  if (e.data === 'refresh' && e.ports[0]) e.waitUntil(fillShell().then(() => e.ports[0].postMessage('ok'), () => e.ports[0].postMessage('fail')));
});
self.addEventListener('fetch', e => {
  const req = e.request; if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.hostname === 'fonts.googleapis.com' || url.hostname === 'fonts.gstatic.com') {
    e.respondWith(caches.open('kibubu-fonts').then(async c => { const hit = await c.match(req); const net = fetch(req).then(r => { if (r.ok || r.type === 'opaque') c.put(req, r.clone()); return r; }).catch(() => hit); return hit || net; }));
    return;
  }
  if (url.origin !== location.origin) return;                       // Microsoft sign-in and OneDrive go straight to the network
  if (req.mode === 'navigate') { e.respondWith(caches.match('index.html').then(r => r || fetch(req))); return; }
  if (url.pathname.endsWith('/config.js')) {
    // 37.2: the saved copy straight away (a slow or flaky network used to hold the whole app on the lock screen),
    // refreshed in the background for next time. Only the very first open waits for the network.
    const refresh = fetch(req).then(r => { if (r.ok) { const cp = r.clone(); caches.open(VERSION).then(c => c.put('config.js', cp)); } return r; });
    e.respondWith(caches.match('config.js').then(hit => { if (hit) { refresh.catch(() => {}); return hit; } return refresh; }));
    return;
  }
  e.respondWith(caches.match(req, { ignoreSearch: true }).then(r => r || fetch(req)));
});

/* ---- background sync: send entries that are waiting, even if Kibubu is closed ---- */
async function sendPending() {
  const c = await caches.open('kibubu-user');
  const r = await c.match('_pending'); if (!r) return;
  const p = await r.json();
  if (!p.url || !p.key || !((p.changes || []).length || (p.settings || []).length)) return;
  const res = await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: p.key, dev: p.dev || '', changes: p.changes || [], settings: p.settings || [], since: Date.now() }), redirect: 'follow' });
  const j = await res.json();
  if (!j.ok) { if (j.error === 'key' || j.error === 'device') return; throw new Error('sync failed'); }
  const latest = await (await c.match('_pending')).json();                     // keep anything logged meanwhile
  const sent = new Set(p.changes.map(x => x.id + JSON.stringify(x)));
  latest.changes = (latest.changes || []).filter(x => !sent.has(x.id + JSON.stringify(x)));
  const sentS = new Set((p.settings || []).map(x => x.key + ':' + x.at));
  latest.settings = (latest.settings || []).filter(x => !sentS.has(x.key + ':' + x.at));
  await c.put('_pending', new Response(JSON.stringify(latest), { headers: { 'Content-Type': 'application/json' } }));
  (await self.clients.matchAll()).forEach(cl => cl.postMessage('bg-synced'));
}
self.addEventListener('sync', e => { if (e.tag === 'kibubu-sync') e.waitUntil(sendPending()); });
self.addEventListener('periodicsync', e => { if (e.tag === 'kibubu-periodic') e.waitUntil(sendPending().catch(() => {})); });

/* ---- notifications: the push only wakes Kibubu; the text comes from your own Apps Script inbox ---- */
const KINDS = {
  reminder: { actions: [{ action: 'add', title: 'Log an entry' }, { action: 'open', title: 'Open Kibubu' }] },
  morning: { actions: [{ action: 'add', title: 'Log an entry' }, { action: 'open', title: 'See the plan' }] },
  evening: { actions: [{ action: 'add', title: 'Add what I missed' }, { action: 'open', title: 'Open Kibubu' }] },
  entry: { actions: [{ action: 'open', title: 'View in Kibubu' }] },
  mpesa: { actions: [{ action: 'open', title: 'Review' }] },
  update: { actions: [{ action: 'open', title: 'Update now' }] }
};
/* 35.6: the picture matches the time of day (the sunrise card says "Good morning", so it only shows in the morning) */
function timeImg() { const h = new Date().getHours(); return h >= 5 && h < 11 ? 'notif-morning.jpg' : h >= 17 || h < 5 ? 'notif-evening.jpg' : 'notif-reminder.jpg'; }
function optsFor(it) {
  const k = KINDS[it.kind] ? it.kind : 'reminder';
  // 30.1: one M-Pesa notification that stays until everything is approved or deleted (the app clears it)
  if (k === 'mpesa') return { body: it.body || '', icon: 'icon-192.png', badge: 'badge-96.png', image: 'notif-entry.jpg', tag: 'kibubu-mpesa', renotify: !it.quiet, silent: !!it.quiet,
    requireInteraction: true, ...(it.quiet ? {} : { vibrate: [2500] }), timestamp: it.ts || Date.now(), actions: KINDS.mpesa.actions, data: { url: it.url || './?smsq=1', kind: 'mpesa' } };
  if (k === 'alert' || k === 'bill' || k === 'report' || k === 'goal') return { body: it.body || '', icon: 'icon-192.png', badge: 'badge-96.png', image: timeImg(), tag: it.tag || ('kibubu-' + k + '-' + (it.ts || Date.now())), renotify: true, vibrate: k === 'alert' ? [200, 100, 200] : [80, 60, 80],
    timestamp: it.ts || Date.now(), actions: [{ action: 'open', title: k === 'report' ? 'See the report' : k === 'bill' ? 'Open bills' : k === 'goal' ? 'Open goals' : 'Open Kibubu' }], data: { url: it.url || './', kind: k } };
  if (k === 'update') return { body: it.body || '', icon: 'icon-192.png', badge: 'badge-96.png', image: timeImg(), tag: 'kibubu-update', renotify: true, vibrate: [60, 40, 60],
    timestamp: it.ts || Date.now(), actions: KINDS.update.actions, data: { url: './?updated=1', kind: 'update' } };
  return { body: it.body || '', icon: 'icon-192.png', badge: 'badge-96.png', image: k === 'morning' ? 'notif-morning.jpg' : k === 'evening' ? 'notif-evening.jpg' : k === 'entry' ? 'notif-entry.jpg' : timeImg(), tag: 'kibubu-' + k + (k === 'entry' || k === 'mpesa' ? '-' + (it.ts || Date.now()) : ''), renotify: true,
    timestamp: it.ts || Date.now(), vibrate: k === 'mpesa' ? [2500] : k === 'entry' ? [40, 60, 40] : [70, 50, 70], requireInteraction: k === 'mpesa', actions: KINDS[k].actions, data: { url: it.url || './', kind: k } };
}
/* 35.6: fetch the waiting notifications, retrying while the phone wakes up (Apps Script can be slow on a cold start).
   If another push already collected them, show nothing extra instead of a stand-in message. */
async function fetchInbox() {
  const a = await (await caches.open('kibubu-user')).match('_auth'); const p = a ? await a.json() : {};
  if (!(p.url && p.key && p.dev)) return { ok: false, items: [] };
  for (let i = 0; i < 3; i++) {
    try {
      const ac = new AbortController(), t = setTimeout(() => ac.abort(), 15000);
      const r = await fetch(p.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: p.key, dev: p.dev, op: 'inbox' }), redirect: 'follow', signal: ac.signal });
      clearTimeout(t); const j = await r.json(); return { ok: true, items: (j && j.items) || [] };
    } catch (e) { await new Promise(r => setTimeout(r, i ? 4000 : 1500)); }
  }
  return { ok: false, items: [] };
}
async function showInbox() {
  const got = await fetchInbox(); let items = got.items;
  if (!items.length) {
    const shown = await self.registration.getNotifications();
    if (shown.length || got.ok) return;   // already on screen, or a parallel push already showed them
    items = [{ kind: 'reminder', title: 'Kibubu has news for you', body: 'Tap to open Kibubu and see what’s new.', url: './' }];
  }
  const lastMp = items.filter(x => x.kind === 'mpesa').pop();
  items = items.filter(x => x.kind !== 'mpesa' || x === lastMp);
  for (const it of items.slice(-3)) { try { await self.registration.showNotification(it.title || 'Kibubu', optsFor(it)); } catch (e) {} }
}
self.addEventListener('push', e => e.waitUntil(showInbox()));
self.addEventListener('notificationclick', e => {
  if (!(e.notification.data && e.notification.data.kind === 'mpesa')) e.notification.close();   // M-Pesa stays until handled
  const url = new URL(e.action === 'add' ? './?add=Expenses' : (e.notification.data && e.notification.data.url) || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const c = list.find(x => x.url.startsWith(self.registration.scope));
    if (c) return c.focus().then(w => (w || c).navigate ? (w || c).navigate(url) : null).catch(() => self.clients.openWindow(url));
    return self.clients.openWindow(url);
  }));
});
