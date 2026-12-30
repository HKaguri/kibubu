/**
 * Kibubu family sync — free, runs in your own Google account.
 * Setup: paste this into Extensions › Apps Script of a new Google Sheet, run "setup" once,
 * then Deploy › New deployment › Web app (Execute as: Me, Who has access: Anyone).
 * Kibubu 24: phone verification and notifications — see setupSecurity and setupNotifications at the bottom.
 */
const SHEET = 'Kibubu Entries';
const HEAD = ['Date', 'Type', 'Category', 'Amount', 'Details', 'Logged by', 'Note', 'Narration', 'ID', 'Logged at', 'Updated at', 'Deleted'];
const C = { date: 0, type: 1, cat: 2, amt: 3, details: 4, by: 5, note: 6, story: 7, id: 8, at: 9, upd: 10, del: 11 };

function setup() {
  const p = PropertiesService.getScriptProperties();
  let key = p.getProperty('KEY');
  if (!key) { key = String(Math.floor(100000 + Math.random() * 900000)); p.setProperty('KEY', key); }
  sheet_();
  SpreadsheetApp.getActive().setSpreadsheetTimeZone('Africa/Nairobi');
  Logger.log('Your Kibubu family code is: ' + key + '   (type it into Kibubu › Me › Family sync on both phones)');
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET, 0);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#ff4a1c').setFontColor('#111111');
    sh.setFrozenRows(1);
    sh.setColumnWidth(5, 320);
    sh.hideColumns(C.id + 1, 4);
  }
  return sh;
}

function doGet(e) {
  if (e && e.parameter && e.parameter.op === 'sms') return ContentService.createTextOutput(JSON.stringify(smsIn_(e.parameter))).setMimeType(ContentService.MimeType.JSON);
  const p = (e && e.parameter) || {};
  if (p.format !== 'csv') return ContentService.createTextOutput('Kibubu sync is running.');
  if (String(p.key || '') !== PropertiesService.getScriptProperties().getProperty('KEY')) return ContentService.createTextOutput('Wrong family code');
  // Live feed for Excel Power Query: every entry that is not deleted, oldest first
  const sh = sheet_(), tz = Session.getScriptTimeZone(), n = sh.getLastRow();
  const vals = n > 1 ? sh.getRange(2, 1, n - 1, HEAD.length).getValues() : [];
  const day = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).slice(0, 10);
  const q = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const isCorr = r => /^(recon\b|balance correction\b)/i.test(String(r[C.note] || '').trim());
  const rows = vals.filter(r => r[C.id] && !r[C.del] && r[C.date] !== '')
    .map(r => ({ d: day(r[C.date]), at: r[C.at] instanceof Date ? r[C.at].getTime() : 0, r: r }))
    .sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.at - b.at)
    // 37.9: balance corrections go to the workbook as Type "Correction": they count in account balances, never in income, spending or savings
    .map(x => [x.d, isCorr(x.r) ? 'Correction' : x.r[C.type], x.r[C.cat], Number(x.r[C.amt]) || 0, x.r[C.details], 'k:' + x.r[C.id] + '|' + String(x.r[C.by]).toLowerCase() + '|' + x.at].map(q).join(','));
  return ContentService.createTextOutput(['Date,Type,Category,Amount,Details,Ref'].concat(rows).join('\r\n')).setMimeType(ContentService.MimeType.CSV);
}

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { if (e && e.parameter && e.parameter.op === 'sms') return out(smsIn_(Object.assign({ text: e.postData && e.postData.contents }, e.parameter))); return out({ ok: false, error: 'bad request' }); }
  if (req.op === 'sms_in') return out(smsIn_(req));
  // 28.9b: SMS forwarder apps that post JSON such as {"from":"MPESA","text":"..."} to ?op=sms&t=TOKEN
  if (e && e.parameter && e.parameter.op === 'sms') return out(smsIn_(Object.assign({ text: req && (req.text || req.message || req.body || req.msg) || '' }, e.parameter)));
  if (String(req.key || '') !== PropertiesService.getScriptProperties().getProperty('KEY')) return out({ ok: false, error: 'key' });
  const sec = security_(req); if (sec) return out(sec);
  const me = deviceOf_(req.dev), secured = PropertiesService.getScriptProperties().getProperty('SECURITY') === 'on';
  if (secured && !me) return out({ ok: false, error: 'device' });
  if (me && (!(me.r[D.seen] instanceof Date) || Date.now() - me.r[D.seen].getTime() > 600000)) me.sh.getRange(me.row, D.seen + 1).setValue(new Date());
  if (req.op === 'devices' || req.op === 'approve' || req.op === 'revoke') return out(me ? devAdmin_(req, me) : { ok: false, error: 'device' });
  if (req.op === 'health') return out(me ? (me.who === 'henry' ? health_(me) : { ok: false, error: 'henry only' }) : { ok: false, error: 'device' });
  if (req.op === 'backup_now') { if (!me || me.who !== 'henry') return out({ ok: false, error: 'henry only' }); try { return out({ ok: true, name: kibubuBackup() }); } catch (x) { return out({ ok: false, error: 'backup', detail: String(x && x.message || x).slice(0, 160) }); } }
  if (req.op === 'sms_token') { if (!me) return out({ ok: false, error: 'device' }); return out({ ok: true, token: smsToken_(me.who, !!req.fresh) }); }
  if (req.op === 'rc_put' || req.op === 'rc_get' || req.op === 'rc_del') {   // 37.6: receipt photos live in the "Kibubu Receipts" Drive folder
    if (!me) return out({ ok: false, error: 'device' });
    try { return out(receipt_(req, me)); } catch (x) { return out({ ok: false, error: 'receipt', detail: String(x && x.message || x).slice(0, 160) }); }
  }
  if (req.op === 'push_key') return out({ ok: true, key: vapid_().pub });
  if (req.op === 'push_sub') { if (!me) return out({ ok: false, error: 'device' }); me.sh.getRange(me.row, D.ep + 1).setValue(String((req.sub || {}).endpoint || '').slice(0, 1000)); return out({ ok: true }); }
  if (req.op === 'inbox') {
    if (!me) return out({ ok: true, items: [] });
    let box = []; try { box = JSON.parse(me.r[D.inbox] || '[]'); } catch (x) {}
    me.sh.getRange(me.row, D.inbox + 1).setValue('[]');
    return out({ ok: true, items: box });
  }
  if (req.op === 'alert') {   // 31.0: overspend alerts from the app, sent once per key to both phones
    if (!me) return out({ ok: false, error: 'device' });
    const P = PropertiesService.getScriptProperties(), k = 'AL_' + String(req.akey || '').replace(/[^A-Za-z0-9|-]+/g, '_').slice(0, 90);
    if (k === 'AL_') return out({ ok: false, error: 'akey' });
    if (P.getProperty(k)) return out({ ok: true, dup: true });
    P.setProperty(k, String(Date.now())); try { pruneAlerts_(); } catch (e) {}
    (req.to === 'both' ? ['henry', 'essie'] : [me.who]).forEach(w => pushTo_(w, [{ kind: 'alert', title: String(req.title || '').slice(0, 120), body: String(req.body || '').slice(0, 300), url: String(req.url || './').slice(0, 60), tag: 'kibubu-' + k.slice(0, 60) }]));
    return out({ ok: true });
  }
  if (req.op === 'push_test') { if (!me) return out({ ok: false, error: 'device' }); return out({ ok: true, reached: pushTo_(me.who, [{ kind: 'reminder', title: 'Notifications are on', body: 'Kibubu will remind you hourly from 7am to 9pm and tell you when ' + PEOPLE_[me.who === 'henry' ? 'essie' : 'henry'] + ' logs an entry.', url: './' }], { urgent: true }) }); }
  if (req.op === 'ask') { try { return out(ask_(req)); } catch (x) { return out({ ok: false, error: 'ai', detail: String(x && x.message || x).slice(0, 160) }); } }
  const lock = LockService.getScriptLock();
  let reply, fresh = [], actor = me ? me.who : '';
  lock.waitLock(25000);
  try {
    const sh = sheet_(), tz = Session.getScriptTimeZone();
    const n = sh.getLastRow();
    const vals = n > 1 ? sh.getRange(2, 1, n - 1, HEAD.length).getValues() : [];
    const at = {};
    vals.forEach((r, i) => { if (r[C.id]) at[String(r[C.id])] = i; });
    const changes = req.changes || [], n0 = vals.length, touched = {};
    changes.forEach(c => {
      const i = at[c.id];
      if (c.del) { if (i !== undefined) { vals[i][C.del] = 'yes' + (c.reason ? ' — ' + String(c.reason).slice(0, 200) : ''); vals[i][C.upd] = new Date(); touched[i] = 1; } return; }
      const p = String(c.d).split('-').map(Number);
      const row = [new Date(p[0], p[1] - 1, p[2]), c.type, c.cat, Number(c.amt), c.details, c.byName, c.note, c.story, c.id, c.at ? new Date(c.at) : '', new Date(), ''];
      if (i !== undefined) { vals[i] = row; touched[i] = 1; } else { at[c.id] = vals.length; vals.push(row); if (!/L$/.test(String(c.id))) { fresh.push(c); if (!actor) actor = String(c.by || ''); } }
    });
    // 37.1: write only what changed (edited rows one by one, new rows as one block) instead of rewriting the whole sheet
    const edited = Object.keys(touched).map(Number).filter(i => i < n0);
    if (edited.length > 40) sh.getRange(2, 1, n0, HEAD.length).setValues(vals.slice(0, n0));
    else edited.forEach(i => sh.getRange(i + 2, 1, 1, HEAD.length).setValues([vals[i]]));
    if (vals.length > n0) {
      sh.getRange(n0 + 2, 1, vals.length - n0, HEAD.length).setValues(vals.slice(n0));
      sh.getRange(n0 + 2, 1, vals.length - n0, 1).setNumberFormat('dd mmm yyyy');
      sh.getRange(n0 + 2, 4, vals.length - n0, 1).setNumberFormat('#,##0.00');
    }
    const day = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).slice(0, 10);
    // 37.1: a phone that synced before sends `since`; it gets only rows changed after that (2 min of slack) plus the ids
    // deleted since, instead of the whole sheet. Every 6 hours (and on first sync) the phone asks for everything.
    const since = Number(req.since) || 0, cut = since ? since - 120000 : 0;
    const upd = r => r[C.upd] instanceof Date ? r[C.upd].getTime() : r[C.at] instanceof Date ? r[C.at].getTime() : 0;
    const gone = cut ? vals.filter(r => r[C.id] && r[C.del] && upd(r) >= cut).map(r => String(r[C.id])) : [];
    const entries = vals.filter(r => r[C.id] && !r[C.del] && r[C.date] !== '' && (!cut || upd(r) >= cut)).map(r => ({
      id: String(r[C.id]), d: day(r[C.date]), type: String(r[C.type]), cat: String(r[C.cat]), amt: Number(r[C.amt]) || 0,
      note: String(r[C.note] || ''), story: String(r[C.story] || ''), by: String(r[C.by] || '').toLowerCase(),
      at: r[C.at] instanceof Date ? r[C.at].getTime() : 0
    }));
    const smsWho = me ? me.who : (PEOPLE_[req.phone] ? req.phone : '');
    try { smsMark_(req.smsDone); } catch (x) {}
    reply = { ok: true, partial: !!cut, gone: gone, now: Date.now(), entries: entries, settings: settings_(req.settings || [], cut ? since : 0, me ? me.who : String(req.who || '')), sheetUrl: SpreadsheetApp.getActive().getUrl(), sms: smsWho ? smsPending_(smsWho) : [], smsTotal: smsWho ? smsCount_(smsWho) : 0 };
  } finally { lock.releaseLock(); }
  try { notifyPartner_(fresh, actor); } catch (x) {}
  try { (req.settings || []).filter(x => x.key === 'shop').slice(-1).forEach(x => notifyShop_(me ? me.who : String(x.by || ''), x.v)); } catch (x) {}
  return out(reply);
}

/* Budgets and photos shared by both phones. One row per setting; the newest change wins. */
const SETTINGS = 'Kibubu Settings';
function settings_(incoming, since, viewer) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SETTINGS);
  if (!sh) { sh = ss.insertSheet(SETTINGS); sh.getRange(1, 1, 1, 4).setValues([['Key', 'Value', 'Updated (ms)', 'By']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  const n = sh.getLastRow();
  const vals = n > 1 ? sh.getRange(2, 1, n - 1, 4).getValues() : [];
  const at = {}; vals.forEach((r, i) => at[String(r[0])] = i);
  let changed = false;
  incoming.forEach(x => {
    if (!x || !x.key) return;
    const i = at[x.key], row = [x.key, String(x.v).slice(0, 49000), Number(x.at) || 0, x.by || ''];
    if (i === undefined) { at[x.key] = vals.length; vals.push(row); changed = true; }
    else if (Number(x.at) > Number(vals[i][2])) { vals[i] = row; changed = true; }
  });
  if (changed && vals.length) sh.getRange(2, 1, vals.length, 4).setNumberFormat('@').setValues(vals);
  // 37.1: a phone that synced recently gets only settings changed since then (10 min of slack for phone clocks)
  const cut = Number(since) ? Number(since) - 600000 : 0;
  return vals.filter(r => !cut || (Number(r[2]) || 0) >= cut).map(r => {
    const key = String(r[0]), o = { key: key, v: String(r[1]), at: Number(r[2]) || 0, by: String(r[3] || '') };
    // 37.5: money-journal notes marked "Only me" never reach the other person's devices (they get a hidden placeholder instead)
    const m = /^jn:(henry|essie):/.exec(key);
    if (m && viewer && m[1] !== viewer) { try { const v = JSON.parse(o.v); if (v && v.priv) o.v = JSON.stringify({ at: v.at, priv: true, hidden: true, del: v.del || 0 }); } catch (e) {} }
    return o;
  });
}
/* 37.6: receipt photos. One JPEG per entry, named <entry id>.jpg, only inside the Kibubu Receipts folder,
   so these calls can never read or remove any other file in the Drive. */
function rcFolder_() { const it = DriveApp.getFoldersByName('Kibubu Receipts'); return it.hasNext() ? it.next() : DriveApp.createFolder('Kibubu Receipts'); }
function receipt_(req, me) {
  const id = String(req.id || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 60); if (!id) return { ok: false, error: 'id' };
  const folder = rcFolder_(), name = id + '.jpg';
  const find = () => { const it = folder.getFilesByName(name); while (it.hasNext()) { const f = it.next(); if (!f.isTrashed()) return f; } return null; };
  if (req.op === 'rc_put') {
    const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(String(req.data || ''));
    if (!m) return { ok: false, error: 'image' };
    if (m[2].length > 4000000) return { ok: false, error: 'too big' };
    const old = find(); if (old) old.setTrashed(true);
    const f = folder.createFile(Utilities.newBlob(Utilities.base64Decode(m[2]), 'image/' + m[1], name));
    f.setDescription('Kibubu receipt · ' + me.who + ' · ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HH:mm'));
    return { ok: true, at: Date.now() };
  }
  if (req.op === 'rc_get') {
    const f = find(); if (!f) return { ok: false, error: 'none' };
    const b = f.getBlob();
    return { ok: true, data: 'data:' + (b.getContentType() || 'image/jpeg') + ';base64,' + Utilities.base64Encode(b.getBytes()) };
  }
  const f = find(); if (f) f.setTrashed(true);
  return { ok: true };
}
/* 37.5: one person's journal notes, read from the settings sheet (for the evening check-in and the weekly review). */
function journal_(who) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SETTINGS); if (!sh || sh.getLastRow() < 2) return [];
  return sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().filter(r => String(r[0]).indexOf('jn:' + who + ':') === 0)
    .map(r => { try { return JSON.parse(r[1]); } catch (e) { return null; } }).filter(n => n && !n.del && n.at);
}

/* ---------------- Kibubu assistant: open-ended answers from Google Gemini (free tier) ----------------
   Setup: get a free key at https://aistudio.google.com/app/apikey, then in Apps Script go to
   Project Settings > Script properties > Add property: GEMINI_KEY = your key. Run testAI once to approve. */
function ask_(req) {
  const P = PropertiesService.getScriptProperties();
  const key = P.getProperty('GEMINI_KEY');
  if (!key) return { ok: false, error: 'nokey' };
  const model = P.getProperty('GEMINI_MODEL') || 'gemini-flash-latest';
  const parse = req.mode === 'parse';
  const sys = parse
    ? 'You turn a spoken or typed instruction into ONE Kibubu money entry for a Kenyan family (Henry and Essie). Reply with JSON only: {"type":"Expenses|Income|Savings|Transfer","amount":number,"category":string,"account":string,"to_account":string,"date":"YYYY-MM-DD","note":string,"withdraw":boolean}. category must be copied exactly from DATA.categories[type] (for Savings it is the savings account). account is copied exactly from DATA.accounts: for Expenses the account it was paid from, for Income the account it went into, for Transfer the source; to_account is the Transfer destination. Use DATA.today for relative dates. If you cannot tell the amount, reply {"error":"short question asking for what is missing"}.'
    : 'You are Kibubu, the friendly family money assistant for Henry and Essie in Kenya. Amounts are in Kenyan shillings (KES). Answer ONLY from DATA (budgets, actuals, forecasts, balances, goals, debts, recurring entries and recent entries). Be concise and practical: lead with the answer and real numbers, then at most 4 short bullet points. When predicting, say what it is based on. Never invent transactions. You cannot log entries yourself: if asked to record something, tell them to phrase it as a command, e.g. "add expense 500 transport from M-Pesa today". Light Swahili greetings are welcome. Not a licensed financial adviser: for big decisions suggest checking with one.';
  const body = {
    system_instruction: { parts: [{ text: sys }] },
    contents: [{ role: 'user', parts: [{ text: 'DATA:\n' + JSON.stringify(req.context || {}).slice(0, 90000) + '\n\n' + (parse ? 'INSTRUCTION: ' : 'QUESTION: ') + String(req.question || '').slice(0, 1000) }] }],
    generationConfig: { temperature: parse ? 0 : 0.4, maxOutputTokens: 900, responseMimeType: parse ? 'application/json' : 'text/plain' }
  };
  // 33.0: when a model is busy (high demand / overloaded / rate limited) wait a moment and try the next one
  const models = [model, 'gemini-2.5-flash', 'gemini-flash-lite-latest', 'gemini-2.0-flash'].filter(function (m, i, arr) { return arr.indexOf(m) === i; });
  let last = '';
  for (let i = 0; i < models.length; i++) {
    const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + models[i] + ':generateContent', { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
    const code = r.getResponseCode(); let j = {};
    try { j = JSON.parse(r.getContentText()); } catch (x) {}
    if (code === 200) {
      const c = (j.candidates || [])[0] || {}, parts = (c.content && c.content.parts) || [], text = parts.map(function (p) { return p.text || ''; }).join('');
      if (text) return { ok: true, answer: text, model: models[i] };
      last = 'empty answer'; continue;
    }
    last = (j.error && j.error.message ? j.error.message : 'HTTP ' + code).slice(0, 160);
    const busy = code === 429 || code >= 500 || /overload|high demand|unavailable|exhausted|try again/i.test(last), missing = code === 404;
    if (!busy && !missing) return { ok: false, error: code === 400 || code === 403 ? 'aikey' : 'ai', detail: last };
    if (busy && i < models.length - 1) Utilities.sleep(700 + 500 * i);
  }
  return { ok: false, error: 'busy', detail: last };
}
function testAI() {
  const r = ask_({ mode: 'chat', question: 'Say hello to Henry and Essie in one short sentence.', context: { today: new Date().toISOString().slice(0, 10) } });
  Logger.log(JSON.stringify(r));
}

/* =====================================================================================
   SECURITY + NOTIFICATIONS (Kibubu 24)
   One-time setup — fill in SECURITY_SETUP below, then run setupSecurity once, and run
   setupNotifications once. Both ask Google for permission the first time; click Allow.
   The values are copied into Script Properties, so future Code.gs updates keep them.
   ===================================================================================== */
const SECURITY_SETUP = {
  henry: { whatsapp: '', callmebotKey: '', email: '' },   // e.g. whatsapp: '+254712345678', email: 'kagurishindano@gmail.com'
  essie: { whatsapp: '', callmebotKey: '', email: '' }
};
const PEOPLE_ = { henry: 'Henry', essie: 'Essie' };
const DEVICES = 'Kibubu Devices';
const DHEAD = ['Token (hashed)', 'Who', 'Phone', 'Status', 'Verified', 'Last seen', 'Push endpoint', 'Inbox', 'Device ID'];
const D = { hash: 0, who: 1, name: 2, status: 3, ver: 4, seen: 5, ep: 6, inbox: 7, dev: 8 };
const TZ = 'Africa/Nairobi';

function setupSecurity() {
  const P = PropertiesService.getScriptProperties();
  Object.keys(SECURITY_SETUP).forEach(w => {
    const s = SECURITY_SETUP[w], up = w.toUpperCase();
    if (s.whatsapp) P.setProperty('WA_' + up, String(s.whatsapp).replace(/[^+\d]/g, ''));
    if (s.callmebotKey) P.setProperty('WAKEY_' + up, String(s.callmebotKey).trim());
    if (s.email) P.setProperty('EMAIL_' + up, String(s.email).trim());
  });
  devSheet_();
  const ready = ['henry', 'essie'].map(w => PEOPLE_[w] + ': ' + (P.getProperty('WA_' + w.toUpperCase()) && P.getProperty('WAKEY_' + w.toUpperCase()) ? 'WhatsApp ✓' : 'no WhatsApp') + (P.getProperty('EMAIL_' + w.toUpperCase()) ? ', email ✓' : ', no email'));
  if (!P.getProperty('WA_HENRY') && !P.getProperty('EMAIL_HENRY')) { Logger.log('Add at least Henry\'s WhatsApp or email first. Security is still OFF.'); return; }
  try { MailApp.getRemainingDailyQuota(); } catch (e) {}
  P.setProperty('SECURITY', 'on');
  Logger.log('Security is ON. Every phone verifies once. ' + ready.join(' · '));
}
function securityOff() { PropertiesService.getScriptProperties().deleteProperty('SECURITY'); Logger.log('Security is OFF: phones no longer need verifying.'); }
/* Emergency: approve the most recent phone waiting for a code (run from the editor). */
function approveLatestPhone() {
  const C = CacheService.getScriptCache(), list = JSON.parse(C.get('pendlist') || '[]');
  if (!list.length) { Logger.log('No phone is waiting. Tap "Send code" on the phone first, then run this within 15 minutes.'); return; }
  const p = list[list.length - 1]; C.put('appr:' + p.dev, '1', 900);
  Logger.log('Approved ' + PEOPLE_[p.who] + '\'s phone (' + p.name + '). It unlocks within a few seconds.');
}

function devSheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(DEVICES);
  if (!sh) { sh = ss.insertSheet(DEVICES); sh.getRange(1, 1, 1, DHEAD.length).setValues([DHEAD]).setFontWeight('bold'); sh.setFrozenRows(1); sh.hideColumns(1); sh.hideColumns(7, 3); }
  return sh;
}
function devRows_() { const sh = devSheet_(), n = sh.getLastRow(); return { sh, vals: n > 1 ? sh.getRange(2, 1, n - 1, DHEAD.length).getValues() : [] }; }
function sha_(s) { return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, String(s)).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join(''); }
function rnd6_() { return String(parseInt(Utilities.getUuid().replace(/-/g, '').slice(0, 12), 16) % 1000000).padStart(6, '0'); }
function mask_(s) { s = String(s || ''); return s.indexOf('@') > 0 ? s.slice(0, 2) + '•••' + s.slice(s.indexOf('@')) : '•••' + s.slice(-3); }
function deviceOf_(token) {
  if (!token) return null;
  const h = sha_(token), d = devRows_();
  for (let i = 0; i < d.vals.length; i++) if (d.vals[i][D.hash] === h && d.vals[i][D.status] === 'active') return { row: i + 2, who: String(d.vals[i][D.who]), sh: d.sh, r: d.vals[i] };
  return null;
}
function issueToken_(who, name, devId) {
  const token = Utilities.getUuid() + Utilities.getUuid(), sh = devSheet_();
  sh.appendRow([sha_(token), who, String(name || 'Phone').slice(0, 60), 'active', new Date(), new Date(), '', '[]', devId || '']);
  return token;
}

function sendCode_(who, code, name) {
  const P = PropertiesService.getScriptProperties(), up = who.toUpperCase();
  const msg = 'Kibubu verification code: ' + code + '\n\nIt expires in 15 minutes. It was requested for ' + PEOPLE_[who] + ' on a new phone (' + name + '). If this was not you, ignore this message: nobody can get in without the code.';
  const wa = P.getProperty('WA_' + up), wk = P.getProperty('WAKEY_' + up), em = P.getProperty('EMAIL_' + up);
  let waOk = false;
  if (wa && wk) {
    try {
      const r = UrlFetchApp.fetch('https://api.callmebot.com/whatsapp.php?phone=' + encodeURIComponent(wa) + '&text=' + encodeURIComponent(msg) + '&apikey=' + encodeURIComponent(wk), { muteHttpExceptions: true });
      waOk = r.getResponseCode() === 200 && !/invalid|error|not\s+allowed/i.test(r.getContentText());
    } catch (e) {}
  }
  let emOk = false;
  if (em) {
    try { MailApp.sendEmail({ to: em, subject: 'Kibubu code: ' + code, body: msg, name: 'Kibubu',
      htmlBody: '<div style="font-family:Arial,sans-serif;max-width:420px;margin:auto;padding:28px;border:1px solid #eee;border-radius:16px"><p style="color:#888;font-size:12px;letter-spacing:.12em;text-transform:uppercase;margin:0">Kibubu · phone verification</p><p style="font-size:40px;letter-spacing:10px;font-weight:700;margin:18px 0">' + code + '</p><p style="color:#444;line-height:1.5">It expires in 15 minutes. It was requested for <b>' + PEOPLE_[who] + '</b> on a new phone (' + name + ').</p><p style="color:#888;font-size:13px">Not you? Ignore this email. Nobody can get in without the code.</p></div>' }); emOk = true; } catch (e) {}
  }
  if (waOk && emOk) return { via: 'both', to: mask_(wa), email: mask_(em) };
  if (waOk) return { via: 'whatsapp', to: mask_(wa) };
  if (emOk) return { via: 'email', to: mask_(em) };
  return { via: 'none' };
}

/* Ops that work before a phone is verified. Everything else needs a verified phone when SECURITY is on. */
function security_(req) {
  const C = CacheService.getScriptCache(), who = String(req.who || ''), dev = String(req.dev_id || '').slice(0, 64);
  if (req.op === 'otp_send') {
    if (!PEOPLE_[who] || !dev) return { ok: false, error: 'bad request' };
    const n = Number(C.get('otpn:' + who) || 0); if (n >= 6) return { ok: false, error: 'toomany' };
    C.put('otpn:' + who, String(n + 1), 3600);
    const code = rnd6_(), name = String(req.dev_name || 'Phone').slice(0, 60);
    const prev = JSON.parse(C.get('otp:' + dev) || 'null'), hs = ((prev && prev.who === who && prev.hs) || []).filter(x => Date.now() - x.t < 900000).slice(-2);
    hs.push({ h: sha_(code), t: Date.now() });
    C.put('otp:' + dev, JSON.stringify({ who: who, hs: hs, tries: 0, name: name }), 900);
    const list = JSON.parse(C.get('pendlist') || '[]').filter(p => p.dev !== dev && Date.now() - p.t < 900000);
    list.push({ dev: dev, who: who, name: name, t: Date.now() }); C.put('pendlist', JSON.stringify(list.slice(-10)), 900);
    const s = sendCode_(who, code, name);
    return { ok: true, via: s.via, to: s.to || '' };
  }
  if (req.op === 'otp_verify') {
    const o = JSON.parse(C.get('otp:' + dev) || 'null');
    if (!o) return { ok: false, error: 'expired' };
    if (o.tries >= 5) return { ok: false, error: 'toomany' };
    const h = sha_(String(req.code || '')), good = (o.hs || []).some(x => x.h === h && Date.now() - x.t < 900000);
    if (!good) { o.tries++; C.put('otp:' + dev, JSON.stringify(o), 900); return { ok: false, error: 'wrong', left: Math.max(0, 5 - o.tries) }; }
    C.remove('otp:' + dev); dropPending_(dev);
    return { ok: true, token: issueToken_(o.who, o.name, dev), who: o.who };
  }
  if (req.op === 'otp_poll') {
    if (!C.get('appr:' + dev)) return { ok: false, error: 'wait' };
    const p = JSON.parse(C.get('pendlist') || '[]').filter(x => x.dev === dev)[0];
    C.remove('appr:' + dev); if (!p) return { ok: false, error: 'expired' }; dropPending_(dev);
    return { ok: true, token: issueToken_(p.who, p.name + ' (approved)', dev), who: p.who };
  }
  return null;
}

function dropPending_(dev) { const C = CacheService.getScriptCache(); C.put('pendlist', JSON.stringify(JSON.parse(C.get('pendlist') || '[]').filter(p => p.dev !== dev)), 900); }
/* Henry's tools: list, approve and remove phones */
function devAdmin_(req, me) {
  const C = CacheService.getScriptCache();
  if (me.who !== 'henry') return { ok: false, error: 'henry only' };
  if (req.op === 'approve') { C.put('appr:' + String(req.dev_id), '1', 900); return { ok: true }; }
  const d = devRows_();
  if (req.op === 'revoke') { const r = Number(req.row); if (r >= 2 && r <= d.vals.length + 1) d.sh.getRange(r, D.status + 1).setValue('removed'); return { ok: true }; }
  const fmt = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'd MMM yyyy, HH:mm') : '';
  return { ok: true, me: me.row, phones: d.vals.map((r, i) => ({ row: i + 2, who: String(r[D.who]), name: String(r[D.name]), status: String(r[D.status]), verified: fmt(r[D.ver]), seen: fmt(r[D.seen]), push: !!r[D.ep] })).filter(x => x.status === 'active'),
    pending: JSON.parse(C.get('pendlist') || '[]').filter(p => Date.now() - p.t < 900000) };
}

/* ---------------- Web Push (free, no extra accounts): VAPID signed with a P-256 key made here ---------------- */
const EC_ = (() => {
  const B = s => BigInt(s), ZERO = B(0), ONE = B(1), TWO = B(2), THREE = B(3);
  const P = B('0xffffffff00000001000000000000000000000000ffffffffffffffffffffffff');
  const N = B('0xffffffff00000000ffffffffffffffffbce6faada7179e84f3b9cac2fc632551');
  const G = [B('0x6b17d1f2e12c4247f8bce6e563a440f277037d812deb33a0f4a13945d898c296'), B('0x4fe342e2fe1a7f9b8ee7eb4a7c0f9e162bce33576b315ececbb6406837bf51f5')];
  const mod = (a, m) => { const r = a % m; return r >= ZERO ? r : r + m; };
  const inv = (a, m) => { let [r0, r1, s0, s1] = [mod(a, m), m, ONE, ZERO]; while (r1 !== ZERO) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; } return mod(s0, m); };
  const add = (p, q) => {
    if (!p) return q; if (!q) return p;
    if (p[0] === q[0] && mod(p[1] + q[1], P) === ZERO) return null;
    const l = p[0] === q[0] ? mod(THREE * p[0] * p[0] - THREE, P) * inv(TWO * p[1], P) % P : mod(q[1] - p[1], P) * inv(mod(q[0] - p[0], P), P) % P;
    const x = mod(l * l - p[0] - q[0], P); return [x, mod(l * (p[0] - x) - p[1], P)];
  };
  const mul = (k, pt) => { let r = null, a = pt; while (k > ZERO) { if (k & ONE) r = add(r, a); a = add(a, a); k >>= ONE; } return r; };
  const hex = n => n.toString(16).padStart(64, '0');
  const bytes = h => { const o = []; for (let i = 0; i < h.length; i += 2) { const v = parseInt(h.substr(i, 2), 16); o.push(v > 127 ? v - 256 : v); } return o; };
  const rand = () => mod(B('0x' + (Utilities.getUuid() + Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '')), N - ONE) + ONE;
  return {
    keys() { const d = rand(), Q = mul(d, G); return { d: hex(d), pub: hex(Q[0]) + hex(Q[1]) }; },
    sign(dHex, msg) {   // ES256 over SHA-256(msg); returns 64-byte r||s as signed bytes
      const d = B('0x' + dHex), z = B('0x' + sha_(msg));
      for (;;) { const k = rand(), R = mul(k, G), r = mod(R[0], N); if (r === ZERO) continue; const s = mod(inv(k, N) * (z + r * d), N); if (s === ZERO) continue; return bytes(hex(r) + hex(s)); }
    },
    bytes
  };
})();
const b64u_ = b => Utilities.base64EncodeWebSafe(b).replace(/=+$/, '');
function vapid_() {
  const P = PropertiesService.getScriptProperties();
  let d = P.getProperty('VAPID_D'), pub = P.getProperty('VAPID_PUB');
  if (!d || !pub) { const k = EC_.keys(); d = k.d; pub = b64u_(EC_.bytes('04' + k.pub)); P.setProperty('VAPID_D', d); P.setProperty('VAPID_PUB', pub); }
  return { d: d, pub: pub };
}
function vapidHeader_(endpoint) {
  const v = vapid_(), aud = endpoint.match(/^https?:\/\/[^/]+/)[0];
  const sub = PropertiesService.getScriptProperties().getProperty('EMAIL_HENRY') || 'kibubu@example.com';
  const enc = o => b64u_(Utilities.newBlob(JSON.stringify(o)).getBytes());
  const input = enc({ typ: 'JWT', alg: 'ES256' }) + '.' + enc({ aud: aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'mailto:' + sub });
  return 'vapid t=' + input + '.' + b64u_(EC_.sign(v.d, input)) + ', k=' + v.pub;
}

/* Queue notes for a person and wake their phones. Phones fetch the text from their inbox (op "inbox"). */
let PUSHQ_ = null;   // 35.6: while the hourly job runs, notifications are gathered and sent as one push per person
function pushTo_(who, notes, opts) {
  opts = opts || {};
  if (!notes.length) return 0;
  if (PUSHQ_) { (PUSHQ_[who] = PUSHQ_[who] || []).push.apply(PUSHQ_[who], notes); return 1; }
  const d = devRows_(), reqs = [], rows = [];
  d.vals.forEach((r, i) => {
    if (r[D.who] !== who || r[D.status] !== 'active' || !r[D.ep]) return;
    let box = []; try { box = JSON.parse(r[D.inbox] || '[]'); } catch (e) {}
    box = box.concat(notes.map(n => Object.assign({ ts: Date.now() }, n))).slice(-8);
    d.sh.getRange(i + 2, D.inbox + 1).setValue(JSON.stringify(box));
    reqs.push({ url: String(r[D.ep]), method: 'post', headers: { Authorization: vapidHeader_(String(r[D.ep])), TTL: '43200', Urgency: (opts.urgent || notes.some(n => !n.quiet && !/^(reminder|morning|evening)$/.test(n.kind))) ? 'high' : 'normal' }, payload: '', muteHttpExceptions: true });
    rows.push(i + 2);
  });
  if (!reqs.length) return 0;
  const res = UrlFetchApp.fetchAll(reqs);
  res.forEach((r, j) => { const c = r.getResponseCode(); if (c === 404 || c === 410) d.sh.getRange(rows[j], D.ep + 1).setValue(''); });
  return res.filter(r => r.getResponseCode() < 300).length;
}
function prefs_(who) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SETTINGS); let p = { remind: true, partner: true };
  if (!sh || sh.getLastRow() < 2) return p;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().filter(r => r[0] === 'notif:' + who)[0];
  try { if (v) p = Object.assign(p, JSON.parse(v[1])); } catch (e) {}
  return p;
}
function inWindow_() { const h = Number(Utilities.formatDate(new Date(), TZ, 'H')), m = Number(Utilities.formatDate(new Date(), TZ, 'm')); return h >= 7 && (h < 21 || (h === 21 && m === 0)); }
const money_ = n => 'KES ' + Math.round(n).toLocaleString('en-US');
const verb_ = t => t === 'Income' ? 'received' : t === 'Savings' ? 'saved' : 'spent';

/* Called after a sync: tell the other person about new entries (or keep them for 7am). */
function notifyPartner_(fresh, actor) {
  if (!fresh.length || !PEOPLE_[actor]) return;
  const other = actor === 'henry' ? 'essie' : 'henry';
  if (!prefs_(other).partner) return;
  const name = PEOPLE_[actor];
  const one = fresh.length === 1 ? fresh[0] : null;
  const note = one
    ? fun_(one.type === 'Income' ? 'partnerIn' : one.type === 'Savings' ? 'partnerSave' : 'partnerSpent', { who: name, amt: money_(Math.abs(one.amt)) }, { kind: 'entry', body: one.cat + (one.note ? ' · ' + one.note : '') + ' · ' + Utilities.formatDate(new Date(), TZ, 'HH:mm'), url: './' })
    : fun_('partnerMany', { who: name, n: fresh.length }, { kind: 'entry', body: fresh.slice(0, 3).map(t => money_(Math.abs(t.amt)) + ' ' + t.cat).join(' · ') + (fresh.length > 3 ? ' · and ' + (fresh.length - 3) + ' more' : ''), url: './' });
  pushTo_(other, [note]);   // 30.2: alerts come through at any hour
}

/* Runs every hour (setupNotifications installs it). Alerts (M-Pesa waiting, new version) go out at any hour; the routine log-something nudges stay 7am–9pm. */
function kibubuHourly() {
  PUSHQ_ = {};
  try { kibubuHourlyRun_(); } finally { const q = PUSHQ_; PUSHQ_ = null; Object.keys(q).forEach(w => { try { pushTo_(w, q[w]); } catch (e) {} }); }
}
function kibubuHourlyRun_() {
  PropertiesService.getScriptProperties().setProperty('LAST_HOURLY', String(Date.now()));
  checkUpdate_();
  const inW = inWindow_();
  const h = Number(Utilities.formatDate(new Date(), TZ, 'H')), today = Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd');
  const yest = Utilities.formatDate(new Date(Date.now() - 864e5), TZ, 'yyyy-MM-dd');
  const sh = sheet_(), n = sh.getLastRow(), vals = n > 1 ? sh.getRange(2, 1, n - 1, HEAD.length).getValues() : [];
  const day = v => v instanceof Date ? Utilities.formatDate(v, TZ, 'yyyy-MM-dd') : String(v).slice(0, 10);
  const rows = vals.filter(r => r[C.id] && !r[C.del] && !/L$/.test(String(r[C.id])));
  const P = PropertiesService.getScriptProperties();
  ['henry', 'essie'].forEach(who => {
    const pf = prefs_(who), notes = [], name = PEOPLE_[who];
    const k = 'Q_' + who.toUpperCase(), q = JSON.parse(P.getProperty(k) || '[]');
    if (q.length && pf.partner) {
      const by = q[0].by, cnt = q.reduce((a, x) => a + x.n, 0), sum = q.reduce((a, x) => a + x.sum, 0);
      notes.push({ kind: 'entry', title: fill_(funPick_('awayT', FUN_.away.t), { who: PEOPLE_[by] }), body: PEOPLE_[by] + ' logged ' + cnt + (cnt === 1 ? ' entry' : ' entries') + ' worth ' + money_(sum) + '.', url: './' });
    }
    P.deleteProperty(k);
    const qs = JSON.parse(P.getProperty('QS_' + who.toUpperCase()) || '[]');
    if (qs.length) { notes.push(qs.length === 1 ? qs[0] : { kind: 'entry', title: 'The shopping lists changed ' + qs.length + ' times', body: qs[qs.length - 1].body, url: './?shop=1' }); P.deleteProperty('QS_' + who.toUpperCase()); }
    if (pf.remind && inW) {
      const mine = rows.filter(r => String(r[C.by]).toLowerCase() === who);
      const tSp = mine.filter(r => day(r[C.date]) === today && r[C.type] === 'Expenses'), ySp = mine.filter(r => day(r[C.date]) === yest && r[C.type] === 'Expenses');
      const last = mine.reduce((a, r) => Math.max(a, r[C.at] instanceof Date ? r[C.at].getTime() : 0), 0);
      const tot = tSp.reduce((a, r) => a + Math.abs(Number(r[C.amt]) || 0), 0);
      const ago = last ? Math.round((Date.now() - last) / 60000) : 99999;
      if (h === 7) { const mo = fun_('morning', { name: name }); notes.push({ kind: 'morning', title: mo.title, body: ySp.length ? 'Yesterday: ' + money_(ySp.reduce((a, r) => a + Math.abs(Number(r[C.amt]) || 0), 0)) + ' across ' + ySp.length + (ySp.length === 1 ? ' entry' : ' entries') + '. ' + mo.body : 'A fresh day for the family budget. Log as you go and it stays effortless.', url: './' }); }
      else if (h === 20) notes.push({ kind: 'evening', title: fill_(funPick_('eveningT', FUN_.evening.t), { name: name }), body: tSp.length ? money_(tot) + ' spent today across ' + tSp.length + (tSp.length === 1 ? ' entry' : ' entries') + '. Anything you missed?' : 'No spending logged today. If something slipped through, add it before bed.', url: './?add=Expenses' });
      else if (ago >= 45) notes.push({ kind: 'reminder', title: tSp.length ? fill_(funPick_('nudgeSpentT', FUN_.nudgeSpent.t), { tot: money_(tot) }) : fill_(funPick_('nudgeNoneT', FUN_.nudgeNone.t), { name: name }), body: tSp.length ? 'Last entry ' + (ago < 120 ? ago + ' minutes' : Math.round(ago / 60) + ' hours') + ' ago. Spent, earned or saved anything since?' : 'Fare, airtime, lunch? Logging takes five seconds.', url: './?add=Expenses' });
    }
    if (pf.remind && inW) {   // 37.5: money journal — evening check-in (folded into the 8pm note) and the Sunday 6pm review
      try {
        const J = journal_(who), jday = t => Utilities.formatDate(new Date(t), TZ, 'yyyy-MM-dd');
        if (h === 20 && !J.some(x => jday(x.at) === today)) {
          const ev = notes.filter(x => x.kind === 'evening')[0];
          const line = 'How did money go today? Add a line to your money journal.';
          if (ev) ev.body = (ev.body ? ev.body + ' ' : '') + line; else notes.push({ kind: 'evening', title: 'Evening check-in, ' + name, body: line, url: './?journal=new' });
        }
        if (h === 18 && new Date(today + 'T12:00:00Z').getUTCDay() === 0) {   // Sunday in Nairobi
          const wk = J.filter(x => Date.now() - x.at < 7 * 864e5), kept = wk.filter(x => /^(resisted|win)$/.test(x.type)).reduce((a, x) => a + (Number(x.amt) || 0), 0);
          const urges = wk.filter(x => /^(craving|resisted|impulse)$/.test(x.type)).length, held = wk.filter(x => x.type === 'resisted').length;
          notes.push({ kind: 'reminder', title: 'Your week in your money journal', body: wk.length ? wk.length + (wk.length === 1 ? ' note' : ' notes') + ' this week' + (urges ? ', ' + held + ' of ' + urges + ' urges held back' : '') + (kept ? ', ' + money_(kept) + ' kept' : '') + '. Take two minutes to look back.' : 'No notes this week yet. How did this week go with money?', url: './?journal=week' });
        }
      } catch (e) {}
    }
    if (Number(Utilities.formatDate(new Date(), TZ, 'd')) === 1 && h === 9) notes.push({ kind: 'reminder', title: 'New month: check your balances', body: 'Compare each account in Kibubu with your M-Pesa and bank balances. Two minutes keeps the books true.', url: './?recon=1' });
    const waiting = smsCount_(who);   // 30.1: keep the M-Pesa notification alive every hour while anything waits (37.1: 7am–9pm only)
    if (waiting && inW) notes.push(fun_('waiting', { moves: waiting + (waiting === 1 ? ' M-Pesa move' : ' M-Pesa moves') }, { kind: 'mpesa', quiet: true, url: './?smsq=1' }));
    if (notes.length) pushTo_(who, notes);
  });
  try { moneyHourly_(rows, h, today, day); } catch (e) {}   // 31.0
  try { goalHourly_(h, today); } catch (e) {}   // 34.0
}
function setupNotifications() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'kibubuHourly').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('kibubuHourly').timeBased().everyHours(1).create();
  vapid_();
  Logger.log('Hourly notifications are on (7am–9pm Nairobi time). Turn them on in Kibubu › your photo › Notifications on each phone.');
}
function testPush() { ['henry', 'essie'].forEach(w => Logger.log(PEOPLE_[w] + ': ' + pushTo_(w, [{ kind: 'reminder', title: 'Kibubu notifications work', body: 'This is a test from your Apps Script.', url: './' }], { urgent: true }) + ' phone(s) reached')); }

/* =====================================================================================
   KIBUBU 25: automatic M-Pesa SMS, weekly backups, monthly balance check, health
   ===================================================================================== */
const SMSIN = 'Kibubu SMS Inbox';
const SHEAD = ['Received', 'Who', 'Message', 'Status', 'ID'];
function smsSheet_() {
  const ss = SpreadsheetApp.getActive(); let sh = ss.getSheetByName(SMSIN);
  if (!sh) { sh = ss.insertSheet(SMSIN); sh.getRange(1, 1, 1, SHEAD.length).setValues([SHEAD]).setFontWeight('bold'); sh.setFrozenRows(1); }
  return sh;
}
function smsToken_(who, fresh) {
  const P = PropertiesService.getScriptProperties(), k = 'SMSTOK_' + who.toUpperCase();
  let t = P.getProperty(k);
  if (!t || fresh) { t = Utilities.getUuid().replace(/-/g, '').slice(0, 20); P.setProperty(k, t); }
  return t;
}
/* MacroDroid calls:  <web app URL>?op=sms&t=<token>&text=<the SMS>  (GET or POST) */
function smsIn_(p) {
  const P = PropertiesService.getScriptProperties(), tok = String(p.t || '');
  const who = tok.length >= 16 ? ['henry', 'essie'].filter(w => P.getProperty('SMSTOK_' + w.toUpperCase()) === tok)[0] : null;
  if (!who) return { ok: false, error: 'token' };
  const text = String(p.text || '').replace(/\s+/g, ' ').trim().slice(0, 1200);
  const rb = !/confirmed/i.test(text) && /due|pay|penalty/i.test(text) ? text.match(/\brent\b[^.]{0,80}?\bKSH?S?\.?\s*([\d,]+(?:\.\d{1,2})?)/i) : null;
  if (rb) return { ok: true, rentBill: rentBill_(who, Number(rb[1].replace(/,/g, ''))) };   // 35.7: the landlord's monthly bill
  const bankSms = /MPESA transfer of KES/i.test(text);   // 29.8: bank app transfers to M-Pesa (e.g. Yea)
  if (!bankSms && (!/ksh/i.test(text) || !/confirm/i.test(text))) return { ok: true, ignored: 'not an M-Pesa confirmation' };
  // 37.1: up to 1,000 messages per person in 6 hours are handled normally; beyond that they are still kept (never lost),
  // just without a notification each. Only a runaway flood (over 5,000) is refused.
  const C = CacheService.getScriptCache(), n = Number(C.get('smsn:' + who) || 0); if (n > 5000) return { ok: false, error: 'toomany' };
  C.put('smsn:' + who, String(n + 1), 21600); const quiet = n >= 1000;
  const code = (text.match(/^([A-Z0-9]{10})\b/) || text.match(/MPESA Ref:\s?([A-Z0-9]{10})/i) || [])[1] || '', sh = smsSheet_(), last = sh.getLastRow();
  if (code && last > 1) { const prev = sh.getRange(Math.max(2, last - 300), 3, Math.min(300, last - 1), 1).getValues(); if (prev.some(r => String(r[0]).indexOf(code) === 0)) return { ok: true, ignored: 'duplicate' }; }
  const id = 's' + Date.now().toString(36) + Utilities.getUuid().slice(0, 4);
  sh.appendRow([new Date(), who, text, 'new', id]);
  P.setProperty('SMSLAST_' + who.toUpperCase(), String(Date.now()));   // 31.0: for the forwarder-gone-quiet warning
  const amt = (text.match(/(?:Ksh|KES)\s?([\d,]+(?:\.\d{1,2})?)/i) || [])[1] || '';
  const party = ((text.match(/(?:paid to|sent to|received Ksh\s?[\d,.]+ from)\s+(.+?)(?:\s+\d{9,12})?\.?\s+on \d/i) || [])[1] || (/airtime/i.test(text) ? 'Airtime' : '') || ((text.match(/MPESA transfer of KES\s?[\d,.]+ to (.+?)-\d/i) || [])[1] || '')).trim();
  const verb = bankSms ? 'Bank to M-Pesa' : /received/i.test(text) ? 'Received' : /withdraw/i.test(text) ? 'Withdrew' : /M-?Shwari/i.test(text) ? 'M-Shwari' : 'Paid';
  if (!quiet) try { const n = smsCount_(who); pushTo_(who, [mpesaNote_(verb, amt, party, n)]); } catch (e) {}
  return { ok: true, queued: id };
}
/* 35.7: the landlord's bill sets this month's Water amount (rent is fixed; the rest is water) and tells whoever pays rent */
function rentBill_(who, total) {
  const L = setting_('bills'); if (!Array.isArray(L)) return null;
  const r = L.find(b => b.id === 'rent'), w = L.find(b => b.id === 'water'), rent = r ? Number(r.amt) || 13000 : 13000, water = Math.max(0, Math.round((total - rent) * 100) / 100);
  const to = r && r.who === 'both' ? ['henry', 'essie'] : [(r && r.who) || who];
  if (water <= 2500) { if (w) w.amt = water;
  settings_([{ key: 'bills', v: JSON.stringify(L), at: Date.now(), by: 'server' }, { key: 'rentbill', v: JSON.stringify({ total: total, rent: Math.min(total, rent), water: water, at: Date.now() }), at: Date.now(), by: 'server' }]); }
  const high = water > 2500;   // 35.8: unusually high water: flag it instead of trusting it
  if (high) to.forEach(w2 => pushTo_(w2, [{ kind: 'bill', title: 'Rent bill: ' + money_(total) + ' – check it 👀', body: 'With rent at ' + money_(rent) + ', water would be ' + money_(water) + ', much higher than usual. Open Kibubu and share the bill SMS to confirm how to split it.', url: './?bills', tag: 'kibubu-bill-rent' }]));
  if (high) return { total: total, water: water, high: true };
  const t = fill_(funPick_('rentbillT', ['Rent bill is in: {total} 🏠', 'The landlord says: {total}', 'New rent bill: {total}', 'Rent + water for the month: {total}']), { total: money_(total) });
  to.forEach(w2 => pushTo_(w2, [{ kind: 'bill', title: t, body: 'Rent ' + money_(rent) + ' + Water ' + money_(water) + '. Pay by the 5th to dodge the 10% penalty. Kibubu will split the payment for you.', url: './?bills', tag: 'kibubu-bill-rent' }]));
  return { total: total, water: water };
}
/* 30.1: friendly, not cheesy */
const pick_ = a => a[Math.floor(Math.random() * a.length)];
function mpesaNote_(verb, amt, party, n) {
  const k = verb === 'Received' ? 'mpesaIn' : verb === 'Withdrew' ? 'mpesaCash' : verb === 'M-Shwari' ? 'mpesaSave' : verb === 'Bank to M-Pesa' ? 'mpesaBank' : 'mpesaPaid';
  const o = fun_(k, { amt: money_(Number(String(amt).replace(/,/g, '')) || 0), party: party || (k === 'mpesaIn' ? 'someone' : 'M-Pesa') }, { kind: 'mpesa', url: './?smsq=1' });
  if (n > 1) o.body += ' ' + n + ' waiting in total.';
  return o;
}
/* ---------- 35.4: fun, catchy notifications that never sound the same ----------
   Every kind of notification has its own pools of titles and bodies. funPick_ walks a shuffled bag per pool (script property FB_<pool>),
   so a line only comes back after every other line in that pool has been used. Titles and bodies are drawn separately, so the
   combinations multiply. All notifications except the routine nudges go out with high urgency, so Android delivers them at once
   even when the phone is idle and Kibubu is closed. */
function funPick_(key, arr) {
  const P = PropertiesService.getScriptProperties(), k = 'FB_' + key;
  let st = null; try { st = JSON.parse(P.getProperty(k) || 'null'); } catch (e) {}
  if (!st || st.n !== arr.length || !Array.isArray(st.bag) || !st.bag.length) {
    const bag = arr.map((_, i) => i);
    for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
    if (st && st.last !== undefined && bag.length > 1 && bag[0] === st.last) { const t = bag[0]; bag[0] = bag[1]; bag[1] = t; }
    st = { n: arr.length, bag: bag, last: st ? st.last : undefined };
  }
  const i = st.bag.shift(); st.last = i; P.setProperty(k, JSON.stringify(st)); return arr[i];
}
const fill_ = (s, V) => String(s).replace(/\{(\w+)\}/g, (_, k) => V[k] !== undefined && V[k] !== null ? V[k] : '').replace(/\s+([.,!?…])/g, '$1').replace(/\s{2,}/g, ' ').trim();
function fun_(kind, V, extra) {
  const F = FUN_[kind], o = { title: fill_(funPick_(kind + 'T', F.t), V) };
  if (F.b) o.body = fill_(funPick_(kind + 'B', F.b), V);
  return Object.assign(o, extra || {});
}
const FUN_ = {
  mpesaPaid: {
    t: ['{amt} just left the building 💸', '{party} just got {amt} richer', 'Spotted: {amt} heading to {party}', 'Caught it! {amt} to {party}', 'Your M-Pesa just blinked: −{amt}', '{amt} → {party}', 'That was quick: {amt} gone', 'Money on the move: {amt} to {party}', 'Plot twist: {amt} to {party}', 'Swish! {amt} out', '{amt} said goodbye 👋', 'Receipt alert: {amt} to {party}'],
    b: ['Kibubu snatched it mid-air. Tap to file it.', 'Parked safely. Approve it or bin it, your call.', 'Two taps and it is in the books.', 'Category guessed, account ready. Just say yes.', 'On hold until you give the nod.', 'Log it now, thank yourself at month-end.', 'Your budget wants to know where this went.', 'Quick, approve it before you forget what it was for.']
  },
  mpesaIn: {
    t: ['Money in! +{amt} from {party} 🎉', 'Ding ding: {amt} just landed', '{party} sent you {amt}. Nice.', 'Your wallet just got heavier: +{amt}', '+{amt}. Somebody likes you 😄', 'Fresh {amt} in the house', 'Incoming! {amt} from {party}', 'Cha-ching: +{amt}'],
    b: ['Tap to log it, then maybe stash a slice in savings?', 'Future you says: save a little of this.', 'Log it and watch the month look better.', 'Waiting for your thumbs-up.', 'Before it melts away, give it a job.']
  },
  mpesaCash: {
    t: ['Cash out: {amt} 💵', '{amt} just turned into real paper', 'Agent stop: {amt} withdrawn', 'Cash in hand: {amt}', '{amt} went analogue'],
    b: ['Cash disappears quietly. Track it while it is fresh.', 'Cash is the sneakiest spender. Log it now.', 'Kibubu is holding it. Tap to file.', 'Parked. Tell Kibubu where the cash goes later.']
  },
  mpesaSave: {
    t: ['{amt} tucked away in M-Shwari 🐷', 'Savings move: {amt}', 'Look at you: {amt} into M-Shwari', '{amt} sent to the vault'],
    b: ['Responsible and good-looking. Tap to log.', 'Your goals felt that. Log it to see.', 'Parked for approval. Future you is clapping.']
  },
  mpesaBank: {
    t: ['{amt} hopped from bank to M-Pesa', 'Bank → M-Pesa: {amt}', '{amt} crossed over from the bank', 'Transfer spotted: {amt}'],
    b: ['Counted once, even if two messages arrive.', 'Kibubu pairs the twin messages. Just approve.', 'Parked and paired. Tap to check.']
  },
  waiting: {
    t: ['{moves} still waiting ⏳', 'Still holding {moves} for you', '{moves} getting lonely on hold', 'Psst… {moves} on hold', 'Don’t forget: {moves} to sort'],
    b: ['They will keep, but the books will not balance themselves.', 'Two minutes and your books are spotless.', 'Approve, delete, done.', 'No rush. But nobody else is going to do it 😄']
  },
  partnerSpent: { t: ['{who} just spent {amt} 🛒', '{who} tapped the wallet: {amt}', 'Heads up: {amt} out, courtesy of {who}', '{who}’s wallet just moved: {amt}', '{amt} spent by {who} 👀', '{who} was out and about: {amt}', 'News from {who}: −{amt}'] },
  partnerIn: { t: ['{who} brought home {amt} 🎉', '{who} just got paid {amt}', 'Money in via {who}: +{amt}', 'Good news from {who}: +{amt}', '{who} grew the pot by {amt}'] },
  partnerSave: { t: ['{who} stashed {amt} 🐷', '{who} is building the empire: +{amt}', 'Savings alert: {who} put away {amt}', '{who} fed the piggy bank {amt}'] },
  partnerMany: { t: ['{who} has been busy: {n} entries', '{n} new entries from {who}', '{who} just logged {n} things', 'Catch up: {who} added {n} entries'] },
  away: { t: ['While you were away…', 'Catch-up time ☕', 'Missed anything? Here’s the scoop', 'Quick catch-up from {who}'] },
  shop: { t: ['{who} touched the shopping lists 🛒', 'Shopping list plot twist from {who}', '{who} edited the lists', 'New on the shopping list, via {who}'] },
  morning: {
    t: ['Rise and budget, {name} ☀️', 'Morning, {name}! Fresh shillings, fresh start', 'New day, new numbers, {name}', 'Good morning, money boss {name}', 'Coffee first, then budgets, {name} ☕', 'Up and at ’em, {name}'],
    b: ['Here’s to a mindful day.', 'Let’s keep it tidy today.', 'Small wins add up.', 'Go get it.']
  },
  evening: { t: ['Day’s wrap, {name} 🌙', 'Before you sleep, {name}…', 'Lights out soon. Anything to log?', 'The day in one number, {name}', 'Evening check-in, {name}'] },
  nudgeSpent: { t: ['Today so far: {tot}', '{tot} and counting today', 'Quick tally: {tot} today', 'The meter says {tot} today'] },
  nudgeNone: { t: ['Your wallet’s been suspiciously quiet 🤔', 'Nothing logged yet today… really?', 'Five-second check-in, {name}', 'Spent anything? Kibubu’s all ears', 'Zero entries today. Saint or forgetful? 😄'] },
  billNew: {
    t: ['{bill} is knocking 🚪', 'Psst… {bill} is due {due}', '{bill} o’clock is coming', 'Don’t let {bill} sneak up on you', '{bill}: {days} to go', 'A friendly nudge from {bill}', '{bill} called. It wants {amt}'],
    b: ['{amt} due by {due}. Pay early, sleep easy.', 'Pay it and Kibubu ticks it off on its own.', 'Sort it today and tomorrow’s reminder never comes.', '{amt} by {due}. Future you will be grateful.']
  },
  billPart: {
    t: ['{bill}: {paid} down, {left} to go', 'Almost there with {bill} 💪', '{bill} is {pct} paid', 'Finish line for {bill}: {left} left'],
    b: ['Clear the last {left} by {due} and it is done.', '{paid} of {amt} paid. One more push.', 'So close. {left} and {bill} is history.']
  },
  fuliza: {
    t: ['Fuliza wants its money back 👀', 'Fuliza check: {amt} due {when}', 'Clear Fuliza, dodge the fees', 'Your Fuliza tab: {amt}, due {when}'],
    b: ['Clearing it early saves on the daily charges.', 'Top up M-Pesa and it clears itself.', 'Small now, cheaper than later.']
  },
  fwd: { t: ['Your SMS sidekick fell asleep 😴', 'Hello? No M-Pesa messages for {days} days', 'Is the forwarder on holiday?', 'Quiet… too quiet. {days} days without M-Pesa'] },
  report: { t: ['Your {month} story is ready 📖', 'The {month} verdict is in', '{month}, wrapped 🎁', 'How did {month} go? Find out', 'Your {month} report card has arrived'] },
  update: {
    t: ['Fresh Kibubu just dropped ✨', 'Kibubu {ver} is here', 'New tricks unlocked: Kibubu {ver}', 'Psst… Kibubu got an upgrade', 'Something new is waiting in Kibubu'],
    b: ['Open the app to switch over. Takes a second.', 'Same piggy bank, new tricks. Open Kibubu to get it.', 'Tap to see what’s new.']
  },
  goalDone: {
    t: ['{goal} is FULLY FUNDED 🎉', 'You did it! {goal} unlocked', 'Mission complete: {goal}', '100%. {goal}. Yours.'],
    b: ['{target} saved. Go enjoy it, then pick your next dream in Money plan.', 'Every shilling earned. Celebrate, then set the next goal.']
  }
};

/* ---------- 31.0: bills, forwarder watch, Fuliza due, monthly report ---------- */
function setting_(key) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SETTINGS); if (!sh || sh.getLastRow() < 2) return null;
  const r = sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().filter(x => x[0] === key)[0];
  try { return r ? JSON.parse(r[1]) : null; } catch (e) { return null; }
}
function pruneAlerts_() {
  const P = PropertiesService.getScriptProperties(), cut = Date.now() - 70 * 864e5;
  P.getKeys().filter(k => k.indexOf('AL_') === 0 && Number(P.getProperty(k)) < cut).forEach(k => P.deleteProperty(k));
}
const ord_ = n => n + ([, 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th');
const utc_ = s => { const a = s.split('-').map(Number); return Date.UTC(a[0], a[1] - 1, a[2]); };
const iso_ = ms => new Date(ms).toISOString().slice(0, 10);
function billCycle_(due, today) {   // a payment counts from 15 days before the due date to 15 days after (early rent counts)
  const t = utc_(today), a = today.split('-').map(Number); let d = Date.UTC(a[0], a[1] - 1, due);
  if (t - d > 15 * 864e5) d = Date.UTC(a[0], a[1], due);
  return { due: d, from: iso_(d - 15 * 864e5), to: iso_(d + 15 * 864e5) };
}
function moneyHourly_(rows, h, today, day) {
  const P = PropertiesService.getScriptProperties(), dom = Number(today.slice(8, 10));
  // bills: on their reminder days at 9am until paid; a part payment shows the balance
  if (h === 9) {
    const L = setting_('bills');
    (Array.isArray(L) ? L : []).forEach(b => {
      if (!(b.days || []).map(Number).includes(dom)) return;
      const c = billCycle_(Number(b.due) || 1, today), amt = Number(b.amt) || 0;
      const paid = rows.filter(r => r[C.type] === 'Expenses' && r[C.cat] === b.cat && day(r[C.date]) >= c.from && day(r[C.date]) < c.to).reduce((a, r) => a + Math.abs(Number(r[C.amt]) || 0), 0);
      const left = Math.max(0, Math.round((amt - paid) * 100) / 100);
      if (amt > 0 ? left <= 0 : paid > 0) return;
      const dueTxt = 'the ' + ord_(new Date(c.due).getUTCDate());
      const dn = Math.round((c.due - utc_(today)) / 864e5), BV = { bill: b.name, amt: money_(amt), paid: money_(paid), left: money_(left), due: dueTxt, days: dn + (dn === 1 ? ' day' : ' days'), pct: (amt ? Math.floor(paid / amt * 100) : 0) + '%' };
      const note = fun_(paid > 0 ? 'billPart' : 'billNew', BV, { kind: 'bill', url: './?bills', tag: 'kibubu-bill-' + b.id });
      (b.who === 'both' ? ['henry', 'essie'] : [b.who || 'henry']).forEach(w => pushTo_(w, [note]));
    });
    // Fuliza due within 3 days
    ['henry', 'essie'].forEach(w => {
      const f = setting_('fuliza:' + w); if (!f || !(Number(f.out) > 0) || !f.due) return;
      const n = Math.round((utc_(f.due) - utc_(today)) / 864e5); if (n < 0 || n > 3) return;
      pushTo_(w, [fun_('fuliza', { amt: money_(Number(f.out)), when: n === 0 ? 'today' : 'in ' + n + (n === 1 ? ' day' : ' days') }, { kind: 'alert', url: './?fuliza', tag: 'kibubu-fuliza-' + w })]);
    });
  }
  // the SMS forwarder went quiet: no M-Pesa message for 2+ days
  if (h === 10) ['henry', 'essie'].forEach(w => {
    const last = Number(P.getProperty('SMSLAST_' + w.toUpperCase()) || 0); if (!last) return;
    const days = Math.floor((Date.now() - last) / 864e5); if (days < 2) return;
    pushTo_(w, [{ kind: 'alert', title: fill_(funPick_('fwdT', FUN_.fwd.t), { days: days }), body: 'If you have used M-Pesa since, your phone may have put the SMS forwarder to sleep. Open it, check the rule is on, and set its battery to Unrestricted.', url: './', tag: 'kibubu-fwd-' + w }]);
  });
  // monthly report on the 1st at 8am
  if (dom === 1 && h === 8) {
    const prev = iso_(utc_(today) - 864e5).slice(0, 7), ex = rows.filter(r => r[C.type] === 'Expenses' && day(r[C.date]).slice(0, 7) === prev);
    const total = ex.reduce((a, r) => a + Math.abs(Number(r[C.amt]) || 0), 0), by = {};
    ex.forEach(r => by[r[C.cat]] = (by[r[C.cat]] || 0) + Math.abs(Number(r[C.amt]) || 0));
    const top = Object.keys(by).sort((a, b) => by[b] - by[a])[0], mname = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(prev.slice(5, 7)) - 1];
    ['henry', 'essie'].forEach(w => pushTo_(w, [{ kind: 'report', title: fill_(funPick_('reportT', FUN_.report.t), { month: mname }), body: money_(total) + ' spent across ' + ex.length + ' entries' + (top ? '. Biggest: ' + top : '') + '. Tap for the full report and a PDF.', url: './?report=' + prev, tag: 'kibubu-report-' + prev }]));
  }
}
/* ---------- 34.0: savings-goal reminders, 5 a day (9am, 12pm, 3pm, 6pm, 9pm), never the same twice ---------- */
const GOAL_SLOTS = { 9: 'morning', 12: 'midday', 15: 'afternoon', 18: 'evening', 21: 'night' };
function goalHourly_(h, today) {
  const slot = GOAL_SLOTS[h]; if (!slot) return;
  const G = setting_('goals'); if (!Array.isArray(G) || !G.length) return;
  const snap = setting_('goalsnap') || {}, P = PropertiesService.getScriptProperties();
  G.forEach(g => {
    const owner = g.who || (g.by === 'henry' || g.by === 'essie' ? g.by : 'both'), due = g.due || (/^\d{4}-\d{2}$/.test(g.by || '') ? g.by : '');
    if (!(Number(g.target) > 0) || !due) return;
    const people = owner === 'both' ? ['henry', 'essie'] : [owner];
    const cur = Math.max(0, Number((snap[g.id] || {}).cur) || 0), target = Number(g.target), left = Math.max(0, target - cur), pct = Math.min(100, Math.floor(cur / target * 100));
    if (left <= 0) {   // reached: celebrate once, then stop
      if (P.getProperty('GDONE_' + g.id)) return; P.setProperty('GDONE_' + g.id, '1');
      people.forEach(w => pushTo_(w, [fun_('goalDone', { goal: g.name, target: money_(target) }, { kind: 'goal', url: './?goals', tag: 'kibubu-goal-' + g.id })]));
      return;
    }
    const endDue = Date.UTC(Number(due.slice(0, 4)), Number(due.slice(5, 7)), 0), days = Math.max(1, Math.round((endDue - utc_(today)) / 864e5) + 1);
    const months = Math.max(1, (Number(due.slice(0, 4)) - Number(today.slice(0, 4))) * 12 + Number(due.slice(5, 7)) - Number(today.slice(5, 7)) + 1);
    const d = { goal: g.name, cur, target, left, pct, days, months, perDay: left / days, perWeek: left / days * 7, perMonth: left / months, due, slot, shared: owner === 'both' };
    people.forEach(w => {
      const key = g.id + '_' + w, nKey = 'GN_' + key, hKey = 'GH_' + key;
      let n = Number(P.getProperty(nKey) || 0), seen = []; try { seen = JSON.parse(P.getProperty(hKey) || '[]'); } catch (e) {}
      let note = null;
      for (let k = 0; k < 25; k++) { const c = goalNote_(d, w, n + k); const hsh = c.title + '|' + c.body; if (seen.indexOf(hsh) < 0) { note = c; n = n + k + 1; seen.push(hsh); break; } }
      if (!note) { note = goalNote_(d, w, n); n++; }
      P.setProperty(nKey, String(n)); P.setProperty(hKey, JSON.stringify(seen.slice(-120)));
      pushTo_(w, [{ kind: 'goal', title: note.title, body: note.body, url: './?goals', tag: 'kibubu-goal-' + g.id }]);
    });
  });
}
function goalNote_(d, who, n) {
  const first = who === 'essie' ? 'Essie' : 'Henry', partner = who === 'essie' ? 'Henry' : 'Essie';
  const m = x => money_(Math.ceil(x / 10) * 10), dueLabel = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][Number(d.due.slice(5, 7)) - 1] + ' ' + d.due.slice(0, 4);
  const nextMs = [10, 25, 50, 75, 90, 100].filter(x => x > d.pct)[0] || 100, low = d.goal.toLowerCase();
  const label = String(d.goal).replace(/^\s*(buy(ing)?|get(ting)?|save(ing)? (up )?for|saving for|pay(ing)? for|purchase)\s+(a|an|the|my|our)?\s*/i, '').replace(/\btv\b/ig, 'TV').replace(/^./, c => c.toUpperCase()) || d.goal;
  const V = { goal: label, first, partner, pct: d.pct + '%', cur: money_(d.cur), target: money_(d.target), left: money_(d.left), perDay: m(d.perDay), perWeek: m(d.perWeek), perMonth: m(d.perMonth), half: m(d.perDay / 2), days: String(d.days), months: String(d.months), due: dueLabel, next: nextMs + '%' };
  const fill = s => s.replace(/\{(\w+)\}/g, (_, k) => V[k] !== undefined ? V[k] : '');
  const titles = ['{goal}: {pct} funded', '{left} to go for {goal}', '{days} days to {goal}', '{goal} check-in', 'One step closer to {goal}', '{first}, your {goal} update', "Today's {goal} move", '{perDay} a day does it', 'Your {goal} countdown', '{months} months to {goal}', 'Quick one about {goal}', '{goal} is waiting for you', 'Keep the {goal} streak going', 'Money with a mission: {goal}', '{goal}: {cur} and counting', 'Next stop: {next} of {goal}', '{goal}, by {due}', 'A small win for {goal}', '{goal} progress report', 'Saving for {goal}? Of course you are'];
  const bodies = ['Set aside {perDay} today and you stay right on schedule for {due}.', '{perWeek} a week gets {goal} home by {due}.', '{cur} saved, {left} to go. At {perMonth} a month you land it in {months} months.', 'Skip one small treat today and move it to {goal}. Small moves add up fast.', 'Save just {perDay} every day from now and {goal} is yours by {due}.', 'You are {pct} there. The next {perMonth} pushes you past {next}.', '{left} sounds big. {perDay} a day does not. Same thing, friendlier angle.', 'Round up today\'s spends and send the change to {goal}.', 'Every shilling you park now is one less to find in {due}.', 'Small and steady: {perDay} today, {perDay} tomorrow, {goal} by {due}.', 'Before you pay for anything extra today, ask yourself: {goal} or this?', 'Treat {perWeek} a week like a bill you owe your future self.', 'Even KES 100 today moves the bar. Kibubu will notice.', 'Payday move: send {perMonth} to savings the day income lands, before spending starts.', 'Progress check: {cur} of {target}. Keep that rhythm.', 'Count the days: {days}. Count the shillings: {left}. Both are shrinking.', 'A no-spend hour right now is a little gift to {goal}.', 'Three coffees out, or a step closer to {goal}? Your call.', 'If today\'s budget has a little left over, you know where it can go.', 'The gap is {left}. The plan is {perWeek} a week. The deadline is {due}. Easy maths.'];
  const shared = ['Teamwork: if you and {partner} each put away {half} today, {goal} stays on track.', 'You and {partner} are {pct} of the way to {goal}. Keep passing the baton.', 'Shared goal, shared win: {perWeek} a week between the two of you gets {goal} by {due}.', 'Two people, one {goal}: {left} to go. Split it and it shrinks twice as fast.', 'Check in with {partner} tonight: who adds to {goal} this week?'];
  const open = { morning: ['Good morning, {first}.', 'Morning, {first}.', 'Rise and save, {first}.', 'New day, {first}.'], midday: ['Midday check, {first}.', 'Lunch-break thought, {first}:', 'Halfway through the day, {first}.', 'Quick one, {first}:'], afternoon: ['Afternoon, {first}.', 'Afternoon nudge, {first}:', 'Tea-time thought, {first}:', 'Hey {first},'], evening: ['Evening, {first}.', 'Before dinner, {first}:', 'Winding down, {first}?', 'End-of-day check, {first}:'], night: ['Night check, {first}.', 'Before you sleep, {first}:', 'Last one today, {first}:', 'Good night soon, {first}.'] };
  const flavour = /\btv\b|tele|screen|inch/.test(low) ? ['Front-row seats are getting closer.', 'Movie nights in big-screen size are loading.', 'Somewhere, a remote control is waiting for you.', 'Picture quality: improving daily.', 'The couch is already reserved.', 'Popcorn budget not included.']
    : /car|vehicle|motor/.test(low) ? ['The engine is warming up.', 'Keys are getting closer.', 'Mirror, signal, save.']
    : /house|home|land|plot|rent|deposit/.test(low) ? ['Brick by brick.', 'Your future front door says hi.', 'Foundations first.']
    : /school|fees|education|course/.test(low) ? ['Investing in brains always pays.', 'Knowledge compounds too.', 'Future graduates thank you.']
    : /holiday|trip|travel|vacation|safari|beach/.test(low) ? ['Bags half packed.', 'Sunshine is on layaway.', 'The beach can wait a little.']
    : /phone|laptop|computer/.test(low) ? ['Upgrade incoming.', 'Loading the next model.', 'Battery: charging, savings: charging.']
    : /wedding|ring/.test(low) ? ['Save the date, save the money.', 'Something blue, something saved.']
    : /emergency|rainy|buffer|reserve/.test(low) ? ['Future you says thank you.', 'Calm money is the best money.', 'Umbrella money, sorted.']
    : ['Future you is cheering.', 'Slow and steady wins this one.', 'Little by little, then all at once.', 'Momentum is a beautiful thing.'];
  const tease = ['Psst… news about your {goal} 👀', 'Your {goal} just did something interesting', 'Guess how close {goal} is now', 'A little secret about your {goal}…', 'Spoiler: {goal} is closer than you think', 'Somebody is getting a {goal} 👀', 'Open this if you like good news about {goal}', 'The {goal} update you will want to see', 'Your {goal} number might surprise you', 'The {goal} countdown just moved'];
  const teaseB = ['Tap to see exactly how close {goal} is.', 'One number inside will make you smile.', 'The {goal} ring moved. Come and see.', 'Your next {goal} milestone is nearer than yesterday. Take a peek.', 'Open it. Future you (and {goal}) insisted.', 'It is a good one. Trust us.'];
  if (n % 2 === 1) { const k = (n - 1) / 2; return { title: fill(tease[(k * 3) % tease.length]), body: fill((open[d.slot] || open.morning)[k % 4]) + ' ' + fill(teaseB[(k * 5 + Math.floor(k / tease.length)) % teaseB.length]) }; }
  n = n / 2;
  const T = titles.length, pool = d.shared && n % 3 === 2 ? shared : bodies, B = pool.length, O = open[d.slot] || open.morning;
  const title = fill(titles[(n * 7) % T]);
  const body = fill(O[(n + Math.floor(n / 4)) % O.length]) + ' ' + fill(pool[(n * 11 + Math.floor(n / T)) % B]) + (n % 2 === 0 ? ' ' + flavour[Math.floor(n / 2) % flavour.length] : '');
  return { title: title, body: body };
}

function siteUrl_() { return PropertiesService.getScriptProperties().getProperty('SITE_URL') || 'https://hkaguri.github.io/kibubu/'; }
/* 30.1: tell both phones when a new Kibubu version is on GitHub */
function checkUpdate_() {
  try {
    const r = UrlFetchApp.fetch(siteUrl_() + 'sw.js?t=' + Date.now(), { muteHttpExceptions: true }); if (r.getResponseCode() !== 200) return;
    const v = (r.getContentText().match(/VERSION = 'kibubu-([\d.]+)'/) || [])[1]; if (!v) return;
    const P = PropertiesService.getScriptProperties(), last = P.getProperty('APP_VER'); P.setProperty('APP_VER', v);
    if (!last || last === v) return;
    const up = fun_('update', { ver: v }, { kind: 'update', url: './?updated=1' });
    ['henry', 'essie'].forEach(w => pushTo_(w, [up]));
  } catch (e) {}
}
function smsPending_(who) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SMSIN); if (!sh || sh.getLastRow() < 2) return [];
  // 37.1: oldest first, 30 at a time (the rest follow as these are handled); smsCount_ gives the true number waiting
  return sh.getRange(2, 1, sh.getLastRow() - 1, SHEAD.length).getValues().filter(r => r[1] === who && r[3] === 'new').slice(0, 30).map(r => ({ id: String(r[4]), text: String(r[2]), at: r[0] instanceof Date ? r[0].getTime() : 0 }));
}
function smsCount_(who) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SMSIN); if (!sh || sh.getLastRow() < 2) return 0;
  return sh.getRange(2, 2, sh.getLastRow() - 1, 3).getValues().filter(r => r[0] === who && r[2] === 'new').length;
}
function smsMark_(list) {
  if (!list || !list.length) return;
  const sh = SpreadsheetApp.getActive().getSheetByName(SMSIN); if (!sh || sh.getLastRow() < 2) return;
  const ids = sh.getRange(2, 5, sh.getLastRow() - 1, 1).getValues().map(r => String(r[0]));
  list.forEach(x => { const i = ids.indexOf(String(x.id)); if (i >= 0) sh.getRange(i + 2, 4).setValue(['logged', 'skipped', 'duplicate'].indexOf(x.status) >= 0 ? x.status : 'skipped'); });
}

/* Weekly backup: a dated copy of this whole sheet in Drive › "Kibubu Backups"; keeps the newest 12. */
function kibubuBackup() {
  const ss = SpreadsheetApp.getActive(), file = DriveApp.getFileById(ss.getId());
  const it = DriveApp.getFoldersByName('Kibubu Backups'), folder = it.hasNext() ? it.next() : DriveApp.createFolder('Kibubu Backups');
  const name = 'Kibubu Sync backup ' + Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd HHmm');
  file.makeCopy(name, folder);
  const files = [], fi = folder.getFiles(); while (fi.hasNext()) { const f = fi.next(); if (/^Kibubu Sync backup /.test(f.getName())) files.push(f); }
  files.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(12).forEach(f => f.setTrashed(true));
  PropertiesService.getScriptProperties().setProperty('LAST_BACKUP', JSON.stringify({ at: Date.now(), name: name, url: folder.getUrl(), kept: Math.min(files.length, 12) }));
  return name;
}
function setupBackups() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'kibubuBackup').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('kibubuBackup').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(2).inTimezone(TZ).create();
  const n = kibubuBackup();
  Logger.log('Weekly backups are on (every Sunday about 2am). First backup made now: "' + n + '" in Google Drive › Kibubu Backups. The newest 12 are kept.');
}

/* System health for Henry's Developer panel */
function health_(me) {
  const P = PropertiesService.getScriptProperties(), trig = ScriptApp.getProjectTriggers().map(t => t.getHandlerFunction());
  const d = devRows_(), act = d.vals.filter(r => r[D.status] === 'active');
  let lb = null; try { lb = JSON.parse(P.getProperty('LAST_BACKUP') || 'null'); } catch (e) {}
  const sh = sheet_(), live = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getValues().filter(r => r[C.id] && !r[C.del]).length : 0;
  const sm = SpreadsheetApp.getActive().getSheetByName(SMSIN), smsNew = sm && sm.getLastRow() > 1 ? sm.getRange(2, 4, sm.getLastRow() - 1, 1).getValues().filter(r => r[0] === 'new').length : 0;
  const w = x => ({ whatsapp: !!(P.getProperty('WA_' + x) && P.getProperty('WAKEY_' + x)), email: !!P.getProperty('EMAIL_' + x), sms: !!P.getProperty('SMSTOK_' + x) });
  return { ok: true, server: 25, security: P.getProperty('SECURITY') === 'on', hourly: trig.indexOf('kibubuHourly') >= 0, lastHourly: Number(P.getProperty('LAST_HOURLY') || 0),
    backups: trig.indexOf('kibubuBackup') >= 0, lastBackup: lb, gemini: !!P.getProperty('GEMINI_KEY'), henry: w('HENRY'), essie: w('ESSIE'),
    phones: act.length, pushPhones: act.filter(r => r[D.ep]).length, entries: live, smsNew: smsNew, me: me.who };
}

/* Shopping lists changed: tell the other person (instantly 7am–9pm, otherwise with the 7am summary) */
function notifyShop_(actor, raw) {
  if (!PEOPLE_[actor]) return;
  let v = {}; try { v = typeof raw === 'string' ? JSON.parse(raw) : (raw || {}); } catch (e) {}
  const other = actor === 'henry' ? 'essie' : 'henry';
  if (!prefs_(other).partner) return;
  const note = { kind: 'entry', title: fill_(funPick_('shopT', FUN_.shop.t), { who: PEOPLE_[actor] }), body: String(v.note || 'Open Kibubu to see what changed.').slice(0, 220), url: './?shop=1' };
  pushTo_(other, [note]);   // 30.2: at any hour
}
