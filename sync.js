/* Kibubu: on-phone storage and free sync through a family Google Sheet (Google Apps Script).
   Entries are saved on the phone first and sent when online. Every entry has its own ID,
   so nothing is added twice; edits and deletes reach the other phone, and so do changes made in the sheet. */
(function () {
  'use strict';
  const CFG = window.KIBUBU_CONFIG || {};
  const LS = {
    get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };

  /* ---------------- local database: same calls the app already uses ---------------- */
  const subs = {};   // collection -> [fn]
  const docSubs = {}; // path -> [fn]
  const coll = name => LS.get('kdb:' + name, {});
  function emit(name) {
    const all = coll(name);
    (subs[name] || []).forEach(fn => { try { fn(snapOf(all)); } catch (e) { console.error(e); } });
    Object.keys(docSubs).forEach(p => { if (p.startsWith(name + '/')) { const id = p.slice(name.length + 1); (docSubs[p] || []).forEach(fn => { try { fn(docSnap(id, all[id])); } catch (e) { console.error(e); } }); } });
  }
  const snapOf = all => ({ docs: Object.keys(all).map(id => ({ id, data: () => ({ ...all[id] }) })), metadata: { fromCache: false } });
  const docSnap = (id, v) => ({ id, exists: v !== undefined, data: () => (v === undefined ? undefined : { ...v }) });
  const newId = () => Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(8))).map(b => (b % 36).toString(36)).join('');
  const split = path => { const i = path.indexOf('/'); return [path.slice(0, i), path.slice(i + 1)]; };
  const LocalDB = {
    collection(name) {
      return {
        onSnapshot(fn) { (subs[name] = subs[name] || []).push(fn); setTimeout(() => fn(snapOf(coll(name))), 0); return () => { subs[name] = subs[name].filter(f => f !== fn); }; },
        doc() { return { id: newId() }; }
      };
    },
    doc(path) {
      const [name, id] = split(path);
      return {
        async set(v, opts) { const all = coll(name); all[id] = JSON.parse(JSON.stringify(v)); LS.set('kdb:' + name, all); emit(name); if ((name === 'tx' || name === 'settings') && !(opts && opts.fromCloud)) Cloud.soon(); },
        async delete(opts) { const all = coll(name); delete all[id]; LS.set('kdb:' + name, all); emit(name); if (name === 'tx' && !(opts && opts.fromCloud)) Cloud.soon(); },
        onSnapshot(fn) { (docSubs[path] = docSubs[path] || []).push(fn); setTimeout(() => fn(docSnap(id, coll(name)[id])), 0); return () => {}; }
      };
    },
    all: name => coll(name),
    putAll(name, all) { LS.set('kdb:' + name, all); emit(name); }   // 37.1: one save + one redraw for a whole sync
  };
  addEventListener('storage', e => { if (e.key && e.key.startsWith('kdb:')) emit(e.key.slice(4)); });

  /* ---------------- downloads ---------------- */
  const Downloads = {
    async save({ filename, data }) {
      const blob = data instanceof Blob ? data : new Blob([data], { type: 'text/csv' });
      const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename;
      document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
  };

  /* ---------------- dictation (phone's own speech recognition) ---------------- */
  function Dictation() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition; if (!SR) return null;
    let rec = null, on = false; const h = { p() {}, f() {}, s() {} };
    return {
      active: () => on, onPartial: f => h.p = f, onFinal: f => h.f = f, onState: f => h.s = f,
      start() {
        return new Promise((res, rej) => {
          rec = new SR(); rec.lang = 'en-KE'; rec.interimResults = true; rec.continuous = false;
          rec.onstart = () => { on = true; h.s({ state: 'listening' }); res(); };
          rec.onresult = e => { let fin = '', par = ''; for (let i = e.resultIndex; i < e.results.length; i++) { const r = e.results[i]; if (r.isFinal) fin += r[0].transcript; else par += r[0].transcript; } if (par) h.p({ text: par }); if (fin) h.f({ text: ' ' + fin.trim() }); };
          rec.onerror = ev => { on = false; h.s({ state: 'idle', reason: ev.error === 'not-allowed' ? 'not_granted' : 'error' }); rej({ code: ev.error === 'not-allowed' ? 'not_granted' : 'error' }); };
          rec.onend = () => { on = false; h.p({ text: '' }); h.s({ state: 'idle' }); };
          try { rec.start(); } catch (e) { rej(e); }
        });
      },
      stop() { try { rec && rec.stop(); } catch (e) {} on = false; return Promise.resolve(); }
    };
  }

  /* ---------------- template storage on this phone (developer upload) ---------------- */
  const Assets = {
    async upload(blob) { const id = 'tpl' + Date.now().toString(36); const c = await caches.open('kibubu-user'); await c.put(new Request('_blob/' + id), new Response(blob, { headers: { 'Content-Type': 'application/json' } })); return { id }; }
  };

  /* ---------------- sync with the family Google Sheet (free) ---------------- */
  const NAMES = { henry: 'Henry', essie: 'Essie' };
  const compose = t => { const body = [t.note, t.story].filter(Boolean).join(' — '); const who = NAMES[t.by] || ''; return body + (body && who ? ' · ' : '') + who; };
  const sigL = t => JSON.stringify([t.d, t.type, t.cat, Math.round(+t.amt * 100) / 100, t.note || '', t.story || '', t.by || '']);
  const st = LS.get('kibubu-cloud', {}); st.synced = st.synced || {}; st.setSynced = st.setSynced || {}; st.why = st.why || {};
  // Built-in connection: config.js is the source of truth, so clearing app data or a new phone needs no setup.
  if (CFG.syncUrl && /^https:\/\/script\.google/.test(CFG.syncUrl)) st.url = CFG.syncUrl;
  if (CFG.familyCode && !/PASTE/i.test(CFG.familyCode)) st.code = String(CFG.familyCode);
  const BUILT_IN = !!(CFG.syncUrl && /^https:\/\/script\.google/.test(CFG.syncUrl));
  if (!st.devId) st.devId = 'd' + Date.now().toString(36) + Array.from(crypto.getRandomValues(new Uint8Array(10))).map(b => b.toString(16).padStart(2, '0')).join('');
  const saveSt = () => { LS.set('kibubu-cloud', st); writeAuth(); };
  /* lets the service worker read notification text and send waiting entries */
  function writeAuth() { try { caches.open('kibubu-user').then(c => c.put(new Request('_auth'), new Response(JSON.stringify({ url: st.url || '', key: st.code || '', dev: st.token || '' }), { headers: { 'Content-Type': 'application/json' } }))).catch(() => {}); } catch (e) {} }
  let busy = false, again = false, timer = null; const listeners = [];
  const notify = () => { listeners.forEach(f => { try { f(); } catch (e) {} }); if (typeof publishPending === 'function') publishPending(); };

  async function call(body) {
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 30000);
    let r;
    try { r = await fetch(st.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(Object.assign({ dev: st.token || '' }, body)), redirect: 'follow', signal: ctl.signal }); }
    catch (e) { throw { code: 'net' }; } finally { clearTimeout(t); }
    const j = await r.json().catch(() => null);
    if (!j) throw { code: 'bad', msg: 'The sync address did not answer like Kibubu sync. Check the address in Me.' };
    if (!j.ok && body.op) return j;
    if (!j.ok && j.error === 'device') { if (!st.needVerify) { st.needVerify = true; saveSt(); } setTimeout(() => Cloud.onDevice && Cloud.onDevice(), 0); throw { code: 'device', msg: 'This phone needs a one-time verification.' }; }
    if (!j.ok) throw { code: j.error === 'key' ? 'key' : 'bad', msg: j.error === 'key' ? 'The family code is wrong. Check it in Me.' : (j.error || 'Sync failed.') };
    return j;
  }

  async function syncOnce() {
    const local = LocalDB.all('tx'), changes = [], sent = {};
    for (const id of Object.keys(local)) {
      const t = local[id], sg = sigL(t);
      if (st.synced[id] !== sg) { changes.push({ id, d: t.d, type: t.type, cat: t.cat, amt: +t.amt, note: t.note || '', story: t.story || '', by: t.by || '', byName: NAMES[t.by] || '', details: compose(t), at: t.at || 0 }); sent[id] = sg; }
    }
    for (const id of Object.keys(st.synced)) if (!local[id]) changes.push({ id, del: true, reason: st.why[id] || '' });
    const settings = pendingSettings();
    const smsDone = (st.smsDone || []).slice();
    let phone = ''; try { phone = localStorage.getItem('kibubu-phone') || ''; } catch (e) {}
    // 37.1: ask only for what changed since the last sync; a full sync every 6 hours catches edits made in the sheet itself
    const full = !st.since || !st.lastFull || Date.now() - st.lastFull > 6 * 3600e3;
    const res = await call({ key: st.code, changes, settings, smsDone, phone, since: full ? 0 : st.since });
    const partial = !!res.partial;
    if (smsDone.length) st.smsDone = (st.smsDone || []).filter(x => !smsDone.some(y => y.id === x.id));
    if (Array.isArray(res.sms)) { const gone = new Set((st.smsDone || []).map(x => x.id)); st.smsq = res.sms.filter(x => !gone.has(x.id)); }
    if (res.smsTotal !== undefined) st.smsTotal = +res.smsTotal || 0;
    st.sheet = res.sheetUrl || st.sheet;
    const server = new Map((res.entries || []).map(e => [String(e.id), e]));
    // 37.1: apply everything pulled to one copy and save it once (was a full save + redraw per entry: very slow for big syncs)
    const now = LocalDB.all('tx'); let pulled = 0;
    for (const [id, e] of server) {
      const L = now[id];
      if (L && sigL(L) !== (sent[id] || st.synced[id])) continue;               // changed on this phone while syncing: keep for next round
      const t = { d: e.d, type: e.type, cat: e.cat, amt: +e.amt, note: e.note || '', story: e.story || '', by: e.by || '', at: +e.at || 0 };
      if (L) { const keep = { ...L, ...t }; if (sigL(keep) !== sigL(L)) { now[id] = keep; pulled++; } }
      else { now[id] = t; pulled++; }
      st.synced[id] = sigL(t);
    }
    if (!partial) {
      for (const id of Object.keys(now)) {
        if (server.has(id)) continue;
        if (st.synced[id] !== undefined && sigL(now[id]) === st.synced[id]) { delete now[id]; pulled++; }   // deleted on the other phone or in the sheet
      }
      for (const id of Object.keys(st.synced)) if (!server.has(id)) { delete st.synced[id]; delete st.why[id]; }
    } else {
      for (const id of (res.gone || []).map(String)) {   // deleted on the other phone or in the sheet since the last sync
        if (now[id] && st.synced[id] !== undefined && sigL(now[id]) === st.synced[id]) { delete now[id]; pulled++; }
        if (!now[id] || st.synced[id] !== undefined) { delete st.synced[id]; delete st.why[id]; }
      }
      for (const c of changes) if (c.del) { delete st.synced[c.id]; delete st.why[c.id]; }
    }
    if (pulled) LocalDB.putAll('tx', now);
    if (res.now) { st.since = +res.now; if (!partial) st.lastFull = +res.now; }
    if (Array.isArray(res.settings)) {
      st.oldScript = false;
      const mine = LocalDB.all('settings');
      for (const x of res.settings) {
        const L = mine[x.key], at = +x.at || 0;
        let v; try { v = JSON.parse(x.v); } catch (e) { v = x.v; }
        if (!L || at > (+L.at || 0)) { await LocalDB.doc('settings/' + x.key).set({ v, at, by: x.by || '' }, { fromCloud: true }); pulled++; }
        if (!L || at >= (+L.at || 0)) st.setSynced[x.key] = at;
      }
      for (const x of settings) if (st.setSynced[x.key] === undefined || st.setSynced[x.key] < x.at) st.setSynced[x.key] = x.at;
    } else if (settings.length) st.oldScript = true;
    saveSt();
    return { sent: changes.length + settings.length, pulled };
  }

  function pendingSettings() {
    const all = LocalDB.all('settings'), out = [];
    for (const k of Object.keys(all)) { const x = all[k]; if ((+x.at || 0) > (st.setSynced[k] || 0)) out.push({ key: k, v: JSON.stringify(x.v === undefined ? null : x.v), at: +x.at || 0, by: x.by || '' }); }
    return out;
  }
  /* ---- background sync: lets Android send waiting entries even when Kibubu is closed ---- */
  let bgTimer = null;
  function buildChanges() {
    const local = LocalDB.all('tx'), changes = [];
    for (const id of Object.keys(local)) { const t = local[id]; if (st.synced[id] !== sigL(t)) changes.push({ id, d: t.d, type: t.type, cat: t.cat, amt: +t.amt, note: t.note || '', story: t.story || '', by: t.by || '', byName: NAMES[t.by] || '', details: compose(t), at: t.at || 0 }); }
    for (const id of Object.keys(st.synced)) if (!local[id]) changes.push({ id, del: true, reason: st.why[id] || '' });
    return changes;
  }
  function publishPending() {
    clearTimeout(bgTimer);
    bgTimer = setTimeout(async () => {
      try {
        const changes = st.url && st.code ? buildChanges() : [];
        const c = await caches.open('kibubu-user');
        const settings = st.url && st.code && !st.oldScript ? pendingSettings() : [];
        await c.put(new Request('_pending'), new Response(JSON.stringify({ url: st.url || '', key: st.code || '', dev: st.token || '', changes, settings }), { headers: { 'Content-Type': 'application/json' } }));
        if ((changes.length || settings.length) && 'serviceWorker' in navigator) {
          const reg = await navigator.serviceWorker.ready;
          if (reg.sync) await reg.sync.register('kibubu-sync').catch(() => {});
        }
      } catch (e) {}
    }, 300);
  }
  async function registerPeriodic() {
    try {
      const reg = await navigator.serviceWorker.ready;
      if (!reg.periodicSync) return;
      const p = await navigator.permissions.query({ name: 'periodic-background-sync' });
      if (p.state === 'granted') await reg.periodicSync.register('kibubu-periodic', { minInterval: 60 * 60 * 1000 });
    } catch (e) {}
  }

  const Cloud = {
    on(fn) { listeners.push(fn); },
    configured: () => !!(st.url && st.code),
    pending() {
      const local = LocalDB.all('tx'); let n = 0;
      for (const id of Object.keys(local)) if (st.synced[id] !== sigL(local[id])) n++;
      for (const id of Object.keys(st.synced)) if (!local[id]) n++;
      if (!st.oldScript) n += pendingSettings().length;
      return n;
    },
    needsVerify: () => !!st.needVerify,
    smsQueue: () => (st.smsq || []).slice(),
    smsTotal: () => Math.max(0, (+st.smsTotal || 0) - (st.smsDone || []).length),
    smsMark(id, status) { st.smsq = (st.smsq || []).filter(x => x.id !== id); st.smsDone = (st.smsDone || []).concat([{ id, status }]); saveSt(); notify(); this.soon(1500); },
    async op(name, extra) { return call(Object.assign({ key: st.code, op: name }, extra || {})); },
    async deviceName() {
      try { if (navigator.userAgentData && navigator.userAgentData.getHighEntropyValues) { const h = await navigator.userAgentData.getHighEntropyValues(['model', 'platform']); if (h.model) return h.model; } } catch (e) {}
      const m = navigator.userAgent.match(/Android [\d.]+; ([^;)]+)/); return m && m[1] !== 'K' ? m[1] : /Android/.test(navigator.userAgent) ? 'Android phone' : /iPhone/.test(navigator.userAgent) ? 'iPhone' : 'Computer';
    },
    async sendCode(who) { return this.op('otp_send', { who, dev_id: st.devId, dev_name: await this.deviceName() }); },
    async checkCode(code) { const r = await this.op('otp_verify', { dev_id: st.devId, code: String(code) }); if (r.ok) this.trusted(r.token, r.who); return r; },
    async pollApproval() { const r = await this.op('otp_poll', { dev_id: st.devId }); if (r.ok) this.trusted(r.token, r.who); return r; },
    trusted(token, who) { st.token = token; st.tokenWho = who; st.needVerify = false; st.err = null; saveSt(); notify(); this.soon(100); },
    resetDevice() { st.token = ''; st.tokenWho = ''; saveSt(); },
    tokenWho: () => st.tokenWho || '',
    hasToken: () => !!st.token,
    state() { return { errCode: st.errCode || '', builtIn: BUILT_IN, oldScript: !!st.oldScript, configured: this.configured(), busy, last: st.last || 0, err: st.err || null, url: st.url || '', code: st.code || '', sheet: st.sheet || '', pending: this.pending(), online: navigator.onLine }; },
    statusLine() {
      const s = this.state(), n = s.pending, nn = n + (n === 1 ? ' entry' : ' entries');
      if (!n && !s.err) return '';
      if (!s.configured) return nn + ' saved on this phone. Family sync is not set up yet (see Me).';
      if (!s.online) return nn + ' saved on this phone. They sync when you are back online.';
      if (s.busy) return 'Syncing ' + nn + '…';
      if (s.err) return (n ? nn + ' waiting. ' : '') + s.err;
      if (st.oldScript && !n) return '';
      return nn + ' waiting to sync…';
    },
    setDeleteReason(id, reason) { st.why[id] = String(reason || '').slice(0, 200); saveSt(); },
    setup(url, code) { st.url = (url || '').trim(); st.code = (code || '').trim(); st.err = null; st.errCode = ''; saveSt(); notify(); this.soon(100); },
    soon(ms) { clearTimeout(timer); timer = setTimeout(() => this.sync(), ms == null ? 1200 : ms); notify(); },
    async sync() {
      if (busy) { again = true; return; }
      if (!this.configured() || !navigator.onLine) { notify(); return; }
      busy = true; again = false; notify();
      try {
        const r = await syncOnce();
        st.err = null; st.errCode = ''; st.last = Date.now(); saveSt();
        if ((r.sent || r.pulled) && this.onSynced) this.onSynced(r);
      } catch (e) {
        st.err = e.code === 'net' || e.code === 'device' ? null : (e.msg || 'Sync failed. It will try again.'); st.errCode = e.code || 'bad'; saveSt();
        if (e.code === 'net') setTimeout(() => this.sync(), 15000);
      } finally { busy = false; notify(); if (again) setTimeout(() => this.sync(), 300); }
    }
  };
  addEventListener('online', () => Cloud.soon(300));
  if ('serviceWorker' in navigator && !window.KIBUBU_NO_SW) { registerPeriodic(); navigator.serviceWorker.addEventListener('message', e => { if (e.data === 'bg-synced') Cloud.soon(200); }); }
  addEventListener('offline', () => notify());
  setInterval(() => { if (!document.hidden) Cloud.sync(); }, 60000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) Cloud.soon(500); });

  /* ---------------- app updates (service worker) ---------------- */
  const Updates = {
    reg: null, onReady: null,
    init() {
      if (!('serviceWorker' in navigator) || window.KIBUBU_NO_SW) return;
      navigator.serviceWorker.register('sw.js').then(reg => {
        this.reg = reg;
        const check = () => { if (reg.waiting && navigator.serviceWorker.controller) this.onReady && this.onReady(); };
        check();
        reg.addEventListener('updatefound', () => { const w = reg.installing; w && w.addEventListener('statechange', () => { if (w.state === 'installed') check(); }); });
        setInterval(() => reg.update().catch(() => {}), 3600e3);
        reg.update().catch(() => {});
        // 29.7 self-heal: if the offline copy of this page is older than the installed service worker, refetch and reload once
        const ask = (msg) => new Promise(res => { const c = navigator.serviceWorker.controller; if (!c) return res(null); const ch = new MessageChannel(); ch.port1.onmessage = e => res(e.data); c.postMessage(msg, [ch.port2]); setTimeout(() => res(null), 8000); });
        setTimeout(async () => {
          try {
            const v = await ask('version'); const swv = v ? parseFloat(String(v).replace('kibubu-', '')) : 0, pv = +window.KIBUBU_VERSION || 0;
            const key = 'kibubu-heal-' + swv;
            if (swv && pv && swv > pv && !sessionStorage.getItem(key)) { sessionStorage.setItem(key, '1'); if ((await ask('refresh')) === 'ok') location.reload(); }
          } catch (e) {}
        }, 2500);
        document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => {}); });
      }).catch(() => {});
      let reloading = false;
      navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloading) return; reloading = true; location.reload(); });
    },
    apply() { const w = this.reg && this.reg.waiting; if (w) w.postMessage('skip'); else location.reload(); }
  };

  writeAuth();
  window.KibubuGo = { LocalDB, Downloads, Dictation, Assets, Cloud, Updates, _test: { compose, st } };
})();
