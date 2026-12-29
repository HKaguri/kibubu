/* Kibubu 13 features: M-Pesa SMS import, recurring entries, budget alerts, monthly report,
   savings goals, bills & debts, balance fixes, receipts, History filters, shortcuts,
   trends, meal plan, family challenges. Shared lists sync through the family sheet as settings. */
(function () {
  'use strict';
  const K = window.K; if (!K) return;
  const $ = id => document.getElementById(id);
  const S = () => K.S;
  const esc = K.esc, fmt = K.fmt;
  const money = a => (a < 0 ? '−' : '') + 'KES ' + fmt(Math.abs(a));
  const pad2 = n => String(n).padStart(2, '0');
  const ds = x => x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate());
  const today = () => K.todayStr();
  const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return ds(x); };
  const ymOf = d => d.slice(0, 7);
  const prevYm = ym => { const [y, m] = ym.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + pad2(m - 1); };
  const nice = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const setting = k => ((S().set || {})[k] || {}).v;
  const listOf = k => Array.isArray(setting(k)) ? setting(k) : [];
  const saveList = (k, L) => K.setSetting(k, L);
  const canEdit = it => S().owner || !it.by || it.by === S().who;
  const tx = () => K.allTx();
  const mains = () => tx().filter(t => !(K.isLinked(t) && K.mainOf(t)));
  const balances = () => K.savedBy('2000-01-01', '2999-12-31');
  const catsOf = T => (K.APP.cats || {})[T] || [];
  const opt = (v, cur, label) => '<option value="' + esc(v) + '"' + (v === cur ? ' selected' : '') + '>' + esc(label == null ? v : label) + '</option>';
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ---------- styles ---------- */
  const css = document.createElement('style');
  css.textContent = `
  .fx-card{background:var(--card);border-radius:22px;padding:16px;margin:0 0 14px}
  .fx-card h3{margin:0 0 8px;font-size:20px;display:flex;justify-content:space-between;align-items:center;gap:8px}
  .fx-card h3 small{font-size:13px;color:var(--mute);font-weight:600}
  .fx-al{display:flex;gap:10px;align-items:flex-start;padding:9px 0;border-top:1px solid var(--line);font-size:15px}
  .fx-al:first-of-type{border-top:0}.fx-al i{font-style:normal;font-size:18px;line-height:1.2}.fx-al .x{flex:1}
  .fx-al .x small{display:block;color:var(--mute);font-size:13px}.fx-al.bad .x b{color:var(--red)}
  .fx-al .go{flex:none;display:flex;gap:6px}.fx-al .go button{border-radius:999px;padding:6px 12px;font-weight:700;font-size:13px;background:var(--ink);color:var(--bg)}
  .fx-al .go button.g{background:transparent;color:var(--ink);border:1.5px solid var(--line)}
  .fx-tools{display:flex;gap:8px;overflow-x:auto;padding:2px 0 14px;scrollbar-width:none}
  .fx-tools button{flex:none;display:grid;justify-items:center;gap:4px;min-width:84px;padding:12px 10px;border-radius:18px;background:var(--card);font-weight:700;font-size:13px}
  .fx-tools button span{font-size:22px}
  .fx-bar{height:10px;border-radius:9px;background:var(--line);overflow:hidden;margin:6px 0 2px}.fx-bar u{display:block;height:100%;background:var(--red);border-radius:9px;text-decoration:none}
  .fx-row{display:flex;justify-content:space-between;gap:10px;padding:10px 0;border-top:1px solid var(--line)}.fx-row:first-child{border-top:0}
  .fx-row .x{flex:1;min-width:0}.fx-row .x b{display:block}.fx-row .x small{color:var(--mute);font-size:13px}
  .fx-row .act{display:flex;gap:6px;align-items:center;flex:none}.fx-row .act button{font-size:13px;font-weight:700;padding:6px 10px;border-radius:999px;border:1.5px solid var(--line)}
  .fx-form{display:grid;gap:8px;margin-top:10px}.fx-form label{font-weight:700;font-size:13px;color:var(--mute);margin-top:2px}
  .fx-form input,.fx-form select,.fx-form textarea{width:100%;min-height:46px;border-radius:12px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:8px 12px;font-size:16px}
  .fx-form textarea{min-height:130px;font-family:inherit}
  .fx-two{display:grid;grid-template-columns:1fr 1fr;gap:8px}
  .fx-sms{display:flex;gap:8px;margin:2px 0 8px}.fx-sms button{border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px;background:var(--card)}
  .fx-rc{display:flex;align-items:center;gap:8px;margin:4px 0 10px;flex-wrap:wrap}.fx-rc .btn{padding:10px 14px;font-size:15px}.fx-rc button{border-radius:999px;padding:8px 14px;font-weight:700;font-size:14px;background:var(--card)}
  .fx-rc img{width:52px;height:52px;object-fit:cover;border-radius:12px;cursor:zoom-in}
  .fx-hf{display:grid;gap:8px;margin:-2px 0 10px}.fx-hf .r{display:flex;gap:8px}.fx-hf select,.fx-hf input{flex:1;min-width:0;height:42px;border-radius:12px;border:0;background:var(--card);color:var(--ink);padding:0 10px;font-size:14px}
  .fx-tr{display:grid;grid-template-columns:1fr auto 84px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--line);font-size:14px}
  .fx-tr .up{color:var(--red);font-weight:700}.fx-tr .dn{color:#2e9e5b;font-weight:700}.fx-tr svg{width:84px;height:28px}
  .fx-goal{padding:12px 0;border-top:1px solid var(--line)}.fx-goal:first-of-type{border-top:0}.fx-goal b{font-size:17px}.fx-goal small{color:var(--mute);display:block}
  .fx-meal{display:grid;grid-template-columns:auto 1fr auto;gap:4px 10px;font-size:14px}.fx-meal span:first-child{color:var(--mute);font-weight:700}
  .fx-ch{padding:10px 0;border-top:1px solid var(--line)}.fx-ch:first-of-type{border-top:0}.fx-ch small{color:var(--mute)}
  .fx-done{display:inline-block;background:#2e9e5b;color:#fff;border-radius:999px;padding:1px 9px;font-size:12px;font-weight:800;margin-left:6px}
  .fx-fail{display:inline-block;background:var(--line);color:var(--mute);border-radius:999px;padding:1px 9px;font-size:12px;font-weight:800;margin-left:6px}
  .fx-report .big{font:900 30px/1.1 var(--fh)}
  .fx-pill{display:inline-block;font-size:11px;font-weight:800;border-radius:999px;padding:1px 8px;background:var(--line);color:var(--mute);margin-left:6px;vertical-align:middle}
  .tx .rc{margin-left:4px;font-size:13px}
  `;
  document.head.appendChild(css);

  /* =====================================================================
     1. M-PESA SMS IMPORT
     ===================================================================== */
  const HINTS = [[/kplc|token|prepaid|power/i, 'Electricity'], [/naivas|quickmart|quick mart|carrefour|chandarana|magunas|cleanshelf|tuskys|uchumi/i, 'Supermarket Shopping'],
    [/safaricom home|zuku|faiba|wifi|internet/i, 'Wifi'], [/water/i, 'Water'], [/airtime|bundles?/i, 'Airtime'], [/uber|bolt|little cab|fare|matatu|sacco/i, 'Transport to Work'],
    [/rent|landlord|apartments?/i, 'Rent'], [/gas|k-gas|pro ?gas|total gas/i, 'Gas'], [/pharm|chemist|hospital|clinic/i, 'Medication'], [/zeno/i, "Henry's Zeno Salary"], [/thika|sams/i, "Essie's Thika Sams Salary"],
    [/market|soko|mama mboga/i, 'Soko Shopping'], [/salon|barber/i, 'Henry Grooming'], [/java|kfc|pizza|chicken inn|restaurant|cafe|hotel/i, 'Treat Eating Out']];
  function parseMpesa(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    if (!/ksh/i.test(t)) return null;
    const num = s => +String(s).replace(/,/g, '');
    const code = (t.match(/\b([A-Z0-9]{10})\b\s+(?:Confirmed|confirmed)/) || t.match(/^([A-Z0-9]{10})\b/) || [])[1] || '';
    const amtM = t.match(/Ksh\s?([\d,]+(?:\.\d{1,2})?)/i); if (!amtM) return null;
    const amt = num(amtM[1]);
    let d = today(); const dm = t.match(/on (\d{1,2})\/(\d{1,2})\/(\d{2,4})/);
    if (dm) { const y = dm[3].length === 2 ? 2000 + +dm[3] : +dm[3]; d = y + '-' + pad2(+dm[2]) + '-' + pad2(+dm[1]); }
    const fee = num((t.match(/Transaction cost,? Ksh\s?([\d,]+(?:\.\d{1,2})?)/i) || [])[1] || 0);
    const bal = (t.match(/balance is Ksh\s?([\d,]+(?:\.\d{1,2})?)/i) || [])[1];
    let kind = 'Expenses', party = '', how = '';
    let m;
    if ((m = t.match(/received Ksh\s?[\d,.]+ from (.+?)(?: \d{9,12})? on \d/i))) { kind = 'Income'; party = m[1]; how = 'Received'; }
    else if ((m = t.match(/transferred (?:to|from) M-?Shwari/i))) { kind = 'Transfer'; party = 'M-Shwari'; how = /from M-?Shwari/i.test(t) ? 'From M-Shwari' : 'To M-Shwari'; }
    else if ((m = t.match(/paid to (.+?)\.? on \d/i))) { party = m[1]; how = 'Paid'; }
    else if ((m = t.match(/sent to (.+?)(?: for account (\S+))? on \d/i))) { party = m[1] + (m[2] ? ' (acc ' + m[2] + ')' : ''); how = 'Sent'; }
    else if ((m = t.match(/Withdraw Ksh\s?[\d,.]+ from (.+?) New/i))) { kind = 'Transfer'; party = m[1]; how = 'Withdrawn'; }
    else if (/bought Ksh\s?[\d,.]+ of airtime/i.test(t)) { party = 'Airtime'; how = 'Airtime'; }
    party = party.replace(/\s+\d{9,12}$/, '').replace(/\s+/g, ' ').trim();
    const tm = t.match(/ at (\d{1,2}):(\d{2}) ?(AM|PM)/i), ts = tsOf(d, tm);
    // 29.8: money from your bank (e.g. Yea / CO-OP BANK 149444) into M-Pesa is a transfer, not income
    if (kind === 'Income' && /\bBANK\b|\bYEA\b|CO-?OP/i.test(party)) { kind = 'Transfer'; how = 'From bank'; return { code, amt, d, fee, bal, kind, party, how, ts, grp: 'bank>' + S().who, raw: t }; }
    return { code, amt, d, fee, bal, kind, party, how, ts, raw: t };
  }
  function tsOf(d, tm) { const [y, mo, da] = d.split('-').map(Number); let h = tm ? +tm[1] % 12 + (/pm/i.test(tm[3]) ? 12 : 0) : 12; return new Date(y, mo - 1, da, h, tm ? +tm[2] : 0).getTime(); }
  /* 29.8: bank app SMS, e.g. "Dear HENRY, MPESA transfer of KES 100 to ESTHER NDUUME MUMO-2547… at 23-12-2026 05:10 PM was successful.MPESA Ref:ULNLE7IGJ5." */
  // 37.0: a recipient is Henry or Essie only by surname (a first name alone, e.g. "HENRY OTIENO", is someone else)
  const ALIAS = { henry: [/KAGURI/], essie: [/NDUUME/, /\b(ESTHER|ESSIE)\b.*\bMUMO\b/] };
  const whoByName = n => { const u = String(n || '').toUpperCase(); return Object.keys(ALIAS).find(w => ALIAS[w].some(r => r.test(u))) || ''; };
  const bankAcct = () => K.ACCTS().find(a => /yea/i.test(a)) || K.ACCTS().find(a => /co-?op/i.test(a) && !/mmf/i.test(a)) || '';
  function parseBank(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim();
    const m = t.match(/MPESA transfer of KES\s?([\d,]+(?:\.\d{1,2})?) to (.+?)(?:-|\s)((?:\+?254|0)\d{8,9})\b.*?at (\d{1,2})-(\d{1,2})-(\d{4}) (\d{1,2}):(\d{2}) ?(AM|PM)/i);
    if (!m) return null;
    const code = (t.match(/MPESA Ref:\s?([A-Z0-9]{10})/i) || [])[1] || '';
    const d = m[6] + '-' + pad2(+m[5]) + '-' + pad2(+m[4]), ts = tsOf(d, [0, m[7], m[8], m[9]]);
    const party = m[2].replace(/\s+/g, ' ').trim(), to = whoByName(party), phone = '0' + m[3].replace(/\D/g, '').slice(-9);
    // 37.0: a cluster is one recipient = same name AND same phone number, so transfers to Esther and to Henry
    // (or to two people with the same name) made in the same hour are never bundled together
    return { code, amt: +m[1].replace(/,/g, ''), d, fee: 0, bal: null, kind: to ? 'Transfer' : 'Expenses', party, phone, how: to ? 'Bank to M-Pesa' : 'Bank to', to, ts, grp: 'bank>' + (to || party.toUpperCase()) + '>' + phone, src: 'bank', raw: t };
  }
  const parseAny = text => {
    const fz = window.KM && KM.parseFuliza(text);   // 31.0: Fuliza updates the tracker; only its fee becomes something to approve
    if (fz) { try { KM.applyFuliza(fz); } catch (e) {} return fz.fz === 'draw' && fz.fee > 0 ? { kind: 'Expenses', amt: fz.fee, party: 'Fuliza access fee', how: '', code: fz.code, d: K.todayStr(), fee: 0, bal: null, fuliza: true, raw: text } : null; }
    return parseMpesa(text) || parseBank(text);
  };
  function guessCat(p) {
    if (p.fuliza) { const c = catsOf('Expenses').find(x => x === 'Fuliza ' + ((K.PEOPLE[S().who] || {}).name || '')) || catsOf('Expenses').find(x => /fuliza/i.test(x)); if (c) return c; }
    if (p.kind !== 'Income' && window.KM) { const bc = KM.billCatFor(p); if (bc) return bc; }   // 31.0: matches a bill (KPLC, rent…)
    const learned = LS.get('kibubu-smscat', {});
    const key = (p.party || '').toUpperCase();
    if (learned[key] && learned[key].type === (p.kind === 'Income' ? 'Income' : 'Expenses')) return learned[key].cat;
    const T = p.kind === 'Income' ? 'Income' : 'Expenses', cats = catsOf(T);
    if (window.KH) { const hc = KH.catFor(p.party, T); if (hc && cats.includes(hc)) return hc; }   // 37.8: your rules, then what this payee was logged as before
    for (const [re, c] of HINTS) if (re.test(p.party + ' ' + p.how)) { const hit = cats.find(x => x.toLowerCase() === c.toLowerCase()) || cats.find(x => x.toLowerCase().includes(c.toLowerCase().split(' ')[0])); if (hit) return hit; }
    return '';
  }
  const mpesaAcct = () => { const n = K.PEOPLE[S().who].name; return K.ACCTS().find(a => a === 'M-Pesa ' + n) || K.ACCTS().find(a => /m-?pesa/i.test(a)) || ''; };
  const mshwariAcct = () => { const n = K.PEOPLE[S().who].name; return K.ACCTS().find(a => a === 'M-Shwari ' + n) || K.ACCTS().find(a => /m-?shwari/i.test(a)) || ''; };
  function smsDialog(pre) {
    K.dialog('<h3>Import an M-Pesa message</h3><p>Paste the whole SMS. Kibubu fills in the amount, date, who, category and account. You check it before saving.</p><div class="fx-form"><textarea id="sx-t" placeholder="QAB1CD2EFG Confirmed. Ksh1,500.00 paid to NAIVAS…">' + esc(pre || '') + '</textarea></div><div class="err" id="sx-e"></div><div class="btns"><button class="btn red" id="sx-go">Use this message</button>' + (navigator.clipboard && navigator.clipboard.readText ? '<button class="btn ghost" id="sx-paste">Paste</button>' : '') + '<button class="btn ghost" id="sx-x">Cancel</button></div>', close => {
      $('sx-x').onclick = close;
      if ($('sx-paste')) $('sx-paste').onclick = async () => { try { $('sx-t').value = await navigator.clipboard.readText(); } catch (e) { $('sx-e').textContent = 'Long-press the box and choose Paste.'; } };
      $('sx-go').onclick = () => {
        const p = parseAny($('sx-t').value);
        if (!p) { $('sx-e').textContent = 'That doesn\'t look like an M-Pesa message. It should mention Ksh and an amount.'; return; }
        close(); intakeMany($('sx-t').value);
      };
    });
  }
  function applySms(p, smsId) {
    const codes = p.codes || (p.code ? [p.code] : []);
    const note = (p.n > 1 ? p.n + ' × ' : '') + (p.how ? p.how + ' ' : '') + (p.party && p.party !== 'Airtime' ? p.party : '') + (codes.length ? ' · M-Pesa ' + codes.join(', ') : '');
    let d;
    const personAcct = w => { const n = (K.PEOPLE[w] || {}).name; return K.ACCTS().find(a => a === 'M-Pesa ' + n) || ''; };
    if (p.how === 'From bank') d = { type: 'Transfer', amt: String(p.amt), d: p.d, note: note.trim(), acct: bankAcct(), cat: mpesaAcct() };
    else if (p.src === 'bank' && p.to) d = { type: 'Transfer', amt: String(p.amt), d: p.d, note: note.trim(), acct: bankAcct(), cat: personAcct(p.to) || mpesaAcct() };
    else if (p.src === 'bank') { const lr = LS.get('kibubu-smscat', {})[(p.party || '').toUpperCase()]; d = { type: 'Expenses', amt: String(p.amt), d: p.d, note: note.trim(), acct: (lr && lr.acct && K.ACCTS().includes(lr.acct)) ? lr.acct : bankAcct(), cat: guessCat(p) }; }
    else if (p.kind === 'Transfer') {
      const toShwari = p.how === 'To M-Shwari', w = p.how === 'Withdrawn';
      const cash = K.ACCTS().find(a => a === 'Cash ' + K.PEOPLE[S().who].name) || '';
      d = { type: 'Transfer', amt: String(p.amt), d: p.d, note: note.trim(), acct: toShwari || w ? mpesaAcct() : mshwariAcct(), cat: toShwari ? mshwariAcct() : w ? cash : mpesaAcct() };
    } else {
      const lr = LS.get('kibubu-smscat', {})[(p.party || '').toUpperCase()];
      d = { type: p.kind, amt: String(p.amt), d: p.d, note: note.trim(), acct: (lr && lr.acct && K.ACCTS().includes(lr.acct)) ? lr.acct : mpesaAcct(), cat: guessCat(p) };
    }
    d.smsParty = (p.party || '').toUpperCase(); d.smsFee = p.fee > 0 ? p.fee : 0;
    if (smsId) d.smsId = smsId;
    if (p.grp) { d.smsGrp = p.grp; d.smsT0 = p.t0 || p.ts; d.smsT1 = p.t1 || p.ts; d.smsN = p.n || 1; }
    const mg = p.grp && findMerge(p); if (mg) return mergeApprove(p, smsId, mg);
    K.openNew(d);
    K.toast(p.fee > 0 ? 'Filled in from the SMS: KES ' + fmt(p.amt) + ' plus a KES ' + fmt(p.fee) + ' transaction cost, logged as two expenses.' : 'Filled in from the SMS. Check and tap Log it.');
  }

  /* =====================================================================
     9. RECEIPTS (37.6: kept on this phone and synced through the "Kibubu Receipts" Drive folder)
     ===================================================================== */
  const RC = 'kibubu-receipts';
  const rcIds = () => LS.get('kibubu-rcids', []);
  async function rcPutLocal(id, dataUrl) { const c = await caches.open(RC); const b = await (await fetch(dataUrl)).blob(); await c.put(new Request('receipt/' + id), new Response(b, { headers: { 'Content-Type': 'image/jpeg' } })); const L = rcIds(); if (!L.includes(id)) { L.push(id); LS.set('kibubu-rcids', L); } }
  async function rcLocal(id) { try { const c = await caches.open(RC); const r = await c.match('receipt/' + id); if (!r) return null; const b = await r.blob(); return await new Promise(res => { const f = new FileReader(); f.onload = () => res(f.result); f.readAsDataURL(b); }); } catch (e) { return null; } }
  async function rcDelLocal(id) { try { const c = await caches.open(RC); await c.delete('receipt/' + id); } catch (e) {} LS.set('kibubu-rcids', rcIds().filter(x => x !== id)); }
  /* sync: a queue of uploads and removals, sent when online; each done one is recorded as the family setting rc:<entry id> */
  const RCQ = 'kibubu-rcq', rcQ = () => LS.get(RCQ, []);
  const rcMeta = id => { const x = (S().set || {})['rc:' + id]; let v = x && x.v; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { v = null; } } return v && typeof v === 'object' ? v : null; };
  const hasRc = id => rcIds().includes(id) || (() => { const m = rcMeta(id); return !!(m && !m.del); })();
  function rcQueue(id, op) { LS.set(RCQ, rcQ().filter(x => x.id !== id).concat({ id, op })); setTimeout(rcFlush, 50); }
  let rcBusy = false;
  async function rcFlush() {
    const C = window.KibubuGo && KibubuGo.Cloud;
    if (rcBusy || !navigator.onLine || !S().who || !C || !C.state().configured || !rcQ().length) return;
    rcBusy = true;
    try {
      for (const it of rcQ()) {
        if (it.op === 'put') {
          const data = await rcLocal(it.id);
          if (data) { const r = await C.op('rc_put', { id: it.id, data }); if (!r || !r.ok) break; await K.setSetting('rc:' + it.id, { at: r.at || Date.now(), by: S().who }); }
        } else {
          const r = await C.op('rc_del', { id: it.id }); if (!r || !r.ok) break; await K.setSetting('rc:' + it.id, { del: Date.now(), by: S().who });
        }
        LS.set(RCQ, rcQ().filter(x => !(x.id === it.id && x.op === it.op)));
      }
    } catch (e) {} finally { rcBusy = false; }
  }
  setInterval(rcFlush, 30000); addEventListener('online', () => setTimeout(rcFlush, 1500));
  async function rcPut(id, dataUrl) { await rcPutLocal(id, dataUrl); rcQueue(id, 'put'); }
  async function rcDel(id) { await rcDelLocal(id); rcQueue(id, 'del'); }
  async function rcGet(id) {   // this phone first, then the family's Drive folder
    const here = await rcLocal(id); if (here) return here;
    const m = rcMeta(id); if (!m || m.del) return null;
    try { const r = await KibubuGo.Cloud.op('rc_get', { id }); if (r && r.ok && r.data) { await rcPutLocal(id, r.data); return r.data; } } catch (e) {}
    return null;
  }
  async function shrink(file, px, q) {
    const url = URL.createObjectURL(file);
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
      const k = Math.min(1, px / Math.max(img.naturalWidth, img.naturalHeight)), cv = document.createElement('canvas');
      cv.width = Math.round(img.naturalWidth * k); cv.height = Math.round(img.naturalHeight * k);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', q);
    } finally { URL.revokeObjectURL(url); }
  }
  function showReceipt(src, id) {
    const t = id && K.allTx().find(x => x.id === id), m = id && rcMeta(id);
    const who = m && m.by && K.PEOPLE[m.by] ? K.PEOPLE[m.by].name : '';
    const info = t ? '<p style="margin:0 0 10px;color:var(--mute)">' + esc(t.cat) + ' · KES ' + K.fmt(Math.abs(t.amt)) + ' · ' + new Date(t.d + 'T12:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) + (who ? '<br>Photo added by ' + esc(who) + (m.at ? ' on ' + new Date(m.at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : '') : '') + '</p>' : '';
    const name = 'Kibubu receipt ' + (t ? t.d + ' ' + t.cat : '') + '.jpg';
    K.dialog('<h3>Receipt</h3>' + info + '<div id="rv-box" style="max-height:62vh;overflow:auto;border-radius:14px;background:var(--elev,#0001)"><img id="rv-img" src="' + src + '" alt="Receipt photo" style="width:100%;display:block;cursor:zoom-in"></div><p style="margin:6px 0 0;font-size:12.5px;color:var(--mute)">Tap the photo to zoom in or out.</p><div class="btns"><button class="btn ghost" id="rv-x">Close</button><a class="btn ghost" id="rv-dl" style="text-decoration:none;display:inline-flex;align-items:center;justify-content:center" download="' + esc(name) + '" href="' + src + '">Save photo</a>' + (navigator.canShare ? '<button class="btn ghost" id="rv-sh">Share</button>' : '') + '</div>', c => {
      $('rv-x').onclick = c;
      $('rv-img').onclick = () => { const z = $('rv-img').style.width === '220%'; $('rv-img').style.width = z ? '100%' : '220%'; $('rv-img').style.cursor = z ? 'zoom-in' : 'zoom-out'; };
      if ($('rv-sh')) $('rv-sh').onclick = async () => { try { const b = await (await fetch(src)).blob(), f = new File([b], name, { type: 'image/jpeg' }); if (navigator.canShare({ files: [f] })) await navigator.share({ files: [f], title: 'Receipt' }); } catch (e) {} };
    });
  }
  async function openReceipt(id) {
    if (!rcIds().includes(id)) K.toast('Fetching the receipt photo…');
    const src = await rcGet(id);
    if (src) showReceipt(src, id); else K.toast(navigator.onLine ? 'The receipt photo has not reached the family folder yet. Try again shortly.' : 'You are offline. The photo is on the phone that took it.');
  }
  document.addEventListener('click', e => { const p = e.target.closest('.tx .rc'); if (!p) return; const row = p.closest('.tx[data-id]'); if (!row) return; e.preventDefault(); e.stopPropagation(); openReceipt(row.dataset.id); }, true);

  /* ---------- entry sheet additions ---------- */
  let sheetFor = null;
  function drawSheetExtras() {
    const D = S().draft || {}, Dn = () => S().draft || {};
    $('fx-sheet-top').innerHTML = S().editId ? '' : '<div class="fx-sms"><button id="fx-smsbtn" aria-label="Paste an M-Pesa SMS">📩 SMS</button></div>';
    if ($('fx-smsbtn')) $('fx-smsbtn').onclick = () => smsDialog('');
    const has = D.receipt;
    if (D.rcLoading) { $('fx-sheet-bottom').innerHTML = '<div class="fx-rc"><span style="color:var(--mute);font-size:13px">Loading the receipt photo…</span></div>'; return; }
    $('fx-sheet-bottom').innerHTML = '<div class="fx-rc">' + (has ? '<img id="fx-rcimg" src="' + has + '" alt="Receipt photo"><button id="fx-rcdel" aria-label="Remove receipt">✕</button>' : '<label class="btn ghost" for="fx-rccam" style="cursor:pointer" aria-label="Take receipt photo" title="Take receipt photo">📷</label><label class="btn ghost" for="fx-rcfile" style="cursor:pointer" aria-label="Receipt from gallery" title="Receipt from gallery">🖼</label>') + '<input id="fx-rccam" type="file" accept="image/*" capture="environment" hidden><input id="fx-rcfile" type="file" accept="image/*" hidden></div>';
    const pickIn = async e => { const f = e.target.files[0]; e.target.value = ''; S().picking = 0; if (!f) return; try { Dn().receipt = await shrink(f, 1100, .6); Dn().receiptRemoved = false; Dn().receiptTouched = true; } catch (err) { K.toast('Could not read that photo. Try again.'); } drawSheetExtras(); };
    ['fx-rccam', 'fx-rcfile'].forEach(i => { $(i).onclick = () => { S().picking = Date.now(); }; $(i).onchange = pickIn; });
    if ($('fx-rcdel')) $('fx-rcdel').onclick = () => { Dn().receipt = null; Dn().receiptRemoved = true; Dn().receiptTouched = true; drawSheetExtras(); };
    if ($('fx-rcimg')) $('fx-rcimg').onclick = () => showReceipt(Dn().receipt, S().editId);
  }
  new MutationObserver(async () => {
    if ($('sheet').hidden) { sheetFor = null; return; }
    const key = (S().editId || 'new');
    if (sheetFor === key) return; sheetFor = key;
    const D = S().draft || {};
    if (S().editId && D.receipt === undefined) {
      const id = S().editId, local = await rcLocal(id);
      if (local) D.receipt = local;
      else if (hasRc(id)) { D.rcLoading = true; drawSheetExtras(); D.receipt = await rcGet(id); D.rcLoading = false; if (S().editId !== id) return; }
      else D.receipt = null;
    }
    drawSheetExtras();
  }).observe($('sheet'), { attributes: true, attributeFilter: ['hidden'] });

  /* =====================================================================
     2. RECURRING ENTRIES
     ===================================================================== */
  const FREQ = { monthly: 'Every month', '2months': 'Every 2 months', weekly: 'Every week', yearly: 'Every year' };
  function occurrences(it, from, to) {
    const out = []; let d = it.start; let guard = 0;
    while (d <= to && guard++ < 600) {
      if (d >= from) out.push(d);
      const x = new Date(d + 'T12:00:00');
      if (it.freq === 'weekly') x.setDate(x.getDate() + 7);
      else if (it.freq === 'yearly') x.setFullYear(x.getFullYear() + 1);
      else { const step = it.freq === '2months' ? 2 : 1, day = +it.start.slice(8); x.setDate(1); x.setMonth(x.getMonth() + step); const dim = new Date(x.getFullYear(), x.getMonth() + 1, 0).getDate(); x.setDate(Math.min(day, dim)); }
      d = ds(x);
    }
    return out;
  }
  function dueRecurring(ahead) {
    const out = [], t = today(), lim = addDays(t, ahead);
    listOf('recurring').forEach(it => {
      if (it.paused) return;
      occurrences(it, addDays(t, -60), lim).forEach(d => { if (!(it.done || []).includes(d)) out.push({ it, d, late: d < t }); });
    });
    return out.sort((a, b) => a.d.localeCompare(b.d));
  }
  async function markRec(id, d) { const L = listOf('recurring').map(x => x.id === id ? { ...x, done: [...(x.done || []).filter(y => y >= addDays(today(), -120)), d] } : x); await saveList('recurring', L); }
  function logRecurring(it, d) {
    K.dialog('<h3>' + esc(it.cat) + '</h3><p>' + esc(FREQ[it.freq]) + (it.acct ? ' · ' + (it.type === 'Income' ? 'into ' : 'from ') + esc(it.acct) : '') + ' · due ' + nice(d) + '</p><div class="fx-form"><label for="rl-a">Amount (KES)</label><input id="rl-a" type="number" inputmode="decimal" value="' + it.amt + '"></div><div class="btns"><button class="btn red" id="rl-y">Log it</button><button class="btn ghost" id="rl-s">Skip this time</button><button class="btn ghost" id="rl-n">Later</button></div>', close => {
      $('rl-n').onclick = close;
      $('rl-s').onclick = async () => { await markRec(it.id, d); close(); K.toast('Skipped'); K.render(); };
      $('rl-y').onclick = async () => {
        const a = +$('rl-a').value; if (!(a > 0)) return;
        await K.addEntry({ type: it.type, cat: it.cat, amt: String(a), sign: it.sign || 1, acct: it.acct || '', d: d <= today() ? d : today(), note: it.note || 'Recurring' });
        await markRec(it.id, d); close(); K.sfx && K.sfx(K.sfxFor(it.type, false)); K.burst(it.type); K.toast('Logged'); K.render();
      };
    });
  }
  function recurringManager() {
    const L = listOf('recurring');
    const rows = L.length ? L.map(it => '<div class="fx-row"><div class="x"><b>' + esc(it.cat) + ' · ' + money(it.amt) + (it.paused ? '<span class="fx-pill">paused</span>' : '') + '</b><small>' + esc(it.type) + ' · ' + esc(FREQ[it.freq]) + ' from ' + nice(it.start) + (it.acct ? ' · ' + esc(it.acct) : '') + (it.note ? ' · ' + esc(it.note) : '') + '</small></div><div class="act">' + (canEdit(it) ? '<button data-p="' + it.id + '">' + (it.paused ? 'Resume' : 'Pause') + '</button><button data-d="' + it.id + '">Delete</button>' : '') + '</div></div>').join('') : '<p>No recurring entries yet.</p>';
    K.dialog('<h3>Recurring entries</h3><p>Kibubu reminds you on the day, then logs it in one tap.</p><div>' + rows + '</div><div class="btns"><button class="btn red" id="rc-add">+ Add recurring</button><button class="btn ghost" id="rc-x">Close</button></div>', close => {
      $('rc-x').onclick = close; $('rc-add').onclick = () => recurringForm();
      $('dlgbox').querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { await saveList('recurring', listOf('recurring').filter(x => x.id !== b.dataset.d)); recurringManager(); });
      $('dlgbox').querySelectorAll('[data-p]').forEach(b => b.onclick = async () => { await saveList('recurring', listOf('recurring').map(x => x.id === b.dataset.p ? { ...x, paused: !x.paused } : x)); recurringManager(); });
    });
  }
  function recurringForm() {
    const T0 = 'Expenses';
    const catOpts = T => catsOf(T).map(c => opt(c, '')).join('');
    K.dialog('<h3>New recurring entry</h3><div class="fx-form">' +
      '<label for="rf-t">Type</label><select id="rf-t">' + ['Expenses', 'Income', 'Savings'].map(t => opt(t, T0)).join('') + '</select>' +
      '<label for="rf-c">Category</label><select id="rf-c">' + catOpts(T0) + '</select>' +
      '<div class="fx-two"><div><label for="rf-a">Amount (KES)</label><input id="rf-a" type="number" inputmode="decimal"></div><div><label for="rf-f">How often</label><select id="rf-f">' + Object.entries(FREQ).map(([k, v]) => opt(k, 'monthly', v)).join('') + '</select></div></div>' +
      '<label for="rf-s">First (or next) date</label><input id="rf-s" type="date" value="' + today() + '">' +
      '<label for="rf-ac">Account</label><select id="rf-ac">' + opt('', '', 'No account') + K.ACCTS().map(a => opt(a, '')).join('') + '</select>' +
      '<label for="rf-n">Note (optional)</label><input id="rf-n" maxlength="80"></div><div class="err" id="rf-e"></div><div class="btns"><button class="btn red" id="rf-y">Save</button><button class="btn ghost" id="rf-x">Back</button></div>', () => {
      $('rf-t').onchange = () => { $('rf-c').innerHTML = catOpts($('rf-t').value); };
      $('rf-x').onclick = recurringManager;
      $('rf-y').onclick = async () => {
        const it = { id: uid(), type: $('rf-t').value, cat: $('rf-c').value, amt: +$('rf-a').value, freq: $('rf-f').value, start: $('rf-s').value, acct: $('rf-ac').value, note: $('rf-n').value.trim(), by: S().who, done: [] };
        if (!it.cat || !(it.amt > 0) || !it.start) { $('rf-e').textContent = 'Fill in category, amount and date.'; return; }
        await saveList('recurring', listOf('recurring').concat(it)); recurringManager(); K.toast('Recurring entry saved');
      };
    });
  }

  /* =====================================================================
     6. BILLS & DEBTS
     ===================================================================== */
  const paid = it => (it.payments || []).reduce((a, p) => a + (+p.amt || 0), 0);
  function debtsManager() {
    const L = listOf('debts');
    const rows = L.length ? L.map(it => { const left = it.total - paid(it); return '<div class="fx-row"><div class="x"><b>' + esc(it.name) + (left <= 0 ? '<span class="fx-done">settled</span>' : '') + '</b><small>' + (it.dir === 'owed' ? 'Owed to us' : 'We owe') + ' · ' + money(left) + ' left of ' + money(it.total) + (it.due ? ' · due ' + nice(it.due) : '') + '</small><div class="fx-bar"><u style="width:' + Math.min(100, paid(it) / it.total * 100) + '%"></u></div></div><div class="act">' + (left > 0 ? '<button data-pay="' + it.id + '">Payment</button>' : '') + (canEdit(it) ? '<button data-d="' + it.id + '">Delete</button>' : '') + '</div></div>'; }).join('') : '<p>Nothing tracked yet. Add loans, chama contributions, school-fee balances or money someone owes you.</p>';
    K.dialog('<h3>Bills & debts</h3><div>' + rows + '</div><div class="btns"><button class="btn red" id="db-add">+ Add</button><button class="btn ghost" id="db-x">Close</button></div>', close => {
      $('db-x').onclick = close; $('db-add').onclick = debtForm;
      $('dlgbox').querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { await saveList('debts', listOf('debts').filter(x => x.id !== b.dataset.d)); debtsManager(); });
      $('dlgbox').querySelectorAll('[data-pay]').forEach(b => b.onclick = () => payForm(listOf('debts').find(x => x.id === b.dataset.pay)));
    });
  }
  function debtForm() {
    K.dialog('<h3>New bill or debt</h3><div class="fx-form"><label for="df-n">Name</label><input id="df-n" maxlength="60" placeholder="e.g. School fees balance, Chama, Loan from Mum">' +
      '<label for="df-d">Direction</label><select id="df-d">' + opt('owe', 'owe', 'We owe / have to pay') + opt('owed', '', 'Someone owes us') + '</select>' +
      '<div class="fx-two"><div><label for="df-t">Total (KES)</label><input id="df-t" type="number" inputmode="decimal"></div><div><label for="df-due">Due date</label><input id="df-due" type="date"></div></div>' +
      '</div><div class="err" id="df-e"></div><div class="btns"><button class="btn red" id="df-y">Save</button><button class="btn ghost" id="df-x">Back</button></div>', () => {
      $('df-x').onclick = debtsManager;
      $('df-y').onclick = async () => {
        const it = { id: uid(), name: $('df-n').value.trim(), dir: $('df-d').value, total: +$('df-t').value, due: $('df-due').value, payments: [], by: S().who };
        if (!it.name || !(it.total > 0)) { $('df-e').textContent = 'Add a name and a total.'; return; }
        await saveList('debts', listOf('debts').concat(it)); debtsManager();
      };
    });
  }
  function payForm(it) {
    if (!it) return;
    const T = it.dir === 'owed' ? 'Income' : 'Expenses', left = it.total - paid(it);
    K.dialog('<h3>' + esc(it.name) + '</h3><p>' + money(left) + ' left.</p><div class="fx-form"><div class="fx-two"><div><label for="pf-a">Amount (KES)</label><input id="pf-a" type="number" inputmode="decimal" value="' + left + '"></div><div><label for="pf-d">Date</label><input id="pf-d" type="date" value="' + today() + '"></div></div>' +
      '<label class="chk" style="display:flex;gap:10px;align-items:center;color:var(--ink)"><input type="checkbox" id="pf-log" checked style="width:22px;min-height:22px"> Also log it as ' + (T === 'Income' ? 'income' : 'an expense') + '</label>' +
      '<label for="pf-c">Category</label><select id="pf-c">' + catsOf(T).map(c => opt(c, T === 'Income' ? 'Side Hustle' : 'Misceleneous Expenses')).join('') + '</select>' +
      '<label for="pf-ac">Account</label><select id="pf-ac">' + opt('', '', 'No account') + K.ACCTS().map(a => opt(a, (K.ACCTS().find(x => x === 'M-Pesa ' + K.PEOPLE[S().who].name)) || '')).join('') + '</select>' +
      '</div><div class="btns"><button class="btn red" id="pf-y">Save payment</button><button class="btn ghost" id="pf-x">Back</button></div>', () => {
      $('pf-x').onclick = debtsManager;
      $('pf-y').onclick = async () => {
        const a = +$('pf-a').value, d = $('pf-d').value || today(); if (!(a > 0)) return;
        await saveList('debts', listOf('debts').map(x => x.id === it.id ? { ...x, payments: [...(x.payments || []), { d, amt: a, by: S().who }] } : x));
        if ($('pf-log').checked) await K.addEntry({ type: T, cat: $('pf-c').value, amt: String(a), d, acct: $('pf-ac').value, note: it.name });
        K.sfx && K.sfx($('pf-log').checked ? K.sfxFor(T, false) : 'save'); K.toast(a >= left ? it.name + ' settled!' : 'Payment saved'); if (a >= left) K.burst('Income');
        debtsManager();
      };
    });
  }

  /* =====================================================================
     5. SAVINGS GOALS
     ===================================================================== */
  function goalState(g) {
    if (window.KM) { const t = KM.goalStatus(g); return { cur: t.cur, need: t.left, per: t.per, monthsLeft: t.months, pc: t.pct }; }
    const bal = balances(), cur = g.acct ? (bal[g.acct] || 0) : Object.values(bal).reduce((a, b) => a + b, 0);
    const [y, m] = (g.due || (window.KM ? KM.dueOf(g) : '2099-12')).split('-').map(Number), now = new Date();
    const monthsLeft = Math.max(1, (y - now.getFullYear()) * 12 + (m - (now.getMonth() + 1)) + 1);
    const need = Math.max(0, g.target - cur), per = need / monthsLeft;
    return { cur, need, per, monthsLeft, pc: Math.max(0, Math.min(100, cur / g.target * 100)) };
  }
  function goalsHtml(manage) {
    const L = window.KM ? KM.goals() : listOf('goals');
    if (!L.length) return manage ? '<p>No goals yet. Set one, for example "Emergency fund KES 100,000 by Dec 2027".</p>' : '';
    return L.map(g => { const s = goalState(g); return '<div class="fx-goal"><b>' + esc(g.name) + (s.need <= 0 ? '<span class="fx-done">reached</span>' : '') + '</b><div class="fx-bar"><u style="width:' + s.pc + '%"></u></div><small>' + money(s.cur) + ' of ' + money(g.target) + ' · ' + (g.acct ? esc(g.acct) : 'all savings') + ' · by ' + K.monthName(g.due) + (s.need > 0 ? ' · save <b>' + money(Math.ceil(s.per)) + '</b> a month to make it' : '') + '</small>' + (manage && canEdit(g) ? '<div class="act" style="margin-top:6px"><button class="btn ghost" data-d="' + g.id + '" style="padding:4px 12px;font-size:13px">Delete</button></div>' : '') + '</div>'; }).join('');
  }
  function goalsManager() {
    K.dialog('<h3>Savings goals</h3><div>' + goalsHtml(true) + '</div><div class="btns"><button class="btn red" id="gl-add">+ New goal</button><button class="btn ghost" id="gl-x">Close</button></div>', close => {
      $('gl-x').onclick = close;
      $('dlgbox').querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { await saveList('goals', listOf('goals').filter(x => x.id !== b.dataset.d)); goalsManager(); });
      $('gl-add').onclick = () => {
        const y = new Date().getFullYear() + 1;
        K.dialog('<h3>New savings goal</h3><div class="fx-form"><label for="gf-n">Goal</label><input id="gf-n" maxlength="60" placeholder="e.g. Emergency fund">' +
          '<div class="fx-two"><div><label for="gf-t">Target (KES)</label><input id="gf-t" type="number" inputmode="decimal"></div><div><label for="gf-d">By (month)</label><input id="gf-d" type="month" value="' + y + '-12"></div></div>' +
          '<label for="gf-a">Count the balance of</label><select id="gf-a">' + opt('', '', 'All savings together') + K.ACCTS().map(a => opt(a, '')).join('') + '</select></div><div class="err" id="gf-e"></div><div class="btns"><button class="btn red" id="gf-y">Save goal</button><button class="btn ghost" id="gf-x">Back</button></div>', () => {
          $('gf-x').onclick = goalsManager;
          $('gf-y').onclick = async () => {
            const g = { id: uid(), name: $('gf-n').value.trim(), target: +$('gf-t').value, due: $('gf-d').value, acct: $('gf-a').value, by: S().who };
            if (!g.name || !(g.target > 0) || !g.due) { $('gf-e').textContent = 'Fill in the goal, target and month.'; return; }
            await saveList('goals', listOf('goals').concat(g)); goalsManager(); K.burst('Savings');
          };
        });
      };
    });
  }

  /* =====================================================================
     15. FAMILY CHALLENGES
     ===================================================================== */
  const CH = {
    nospend: { label: 'No spending on a category', desc: c => 'No ' + c.cat + ' for ' + c.days + ' days' },
    cap: { label: 'Keep a category under an amount this month', desc: c => 'Keep ' + c.cat + ' under ' + money(c.amt) + ' in ' + K.monthName(c.ym) },
    save: { label: 'Save an amount this month', desc: c => 'Save ' + money(c.amt) + ' in ' + K.monthName(c.ym) },
    streak: { label: 'Log something every day', desc: c => 'Log every day for ' + c.days + ' days' }
  };
  function chState(c) {
    const t = today(), M = mains();
    if (c.kind === 'nospend') {
      const end = addDays(c.start, c.days - 1), spent = M.filter(x => x.type === 'Expenses' && x.cat === c.cat && x.d >= c.start && x.d <= end).reduce((a, x) => a + x.amt, 0);
      const gone = Math.min(c.days, Math.max(0, Math.round((new Date(t) - new Date(c.start)) / 864e5) + 1));
      return { pc: spent > 0 ? 100 : gone / c.days * 100, done: spent === 0 && t > end, fail: spent > 0, note: spent > 0 ? 'Broken: ' + money(spent) + ' spent' : gone + ' of ' + c.days + ' days clean', over: t > end };
    }
    if (c.kind === 'cap') {
      const sp = K.agg(c.ym, 'Expenses')[c.cat] || 0, end = c.ym + '-31';
      return { pc: Math.min(100, sp / c.amt * 100), done: sp <= c.amt && t > end, fail: sp > c.amt, note: money(sp) + ' of ' + money(c.amt), over: t > end };
    }
    if (c.kind === 'save') {
      const sv = Object.values(K.agg(c.ym, 'Savings')).reduce((a, b) => a + b, 0), end = c.ym + '-31';
      return { pc: Math.max(0, Math.min(100, sv / c.amt * 100)), done: sv >= c.amt, fail: sv < c.amt && t > end, note: money(sv) + ' of ' + money(c.amt), over: t > end };
    }
    const end = addDays(c.start, c.days - 1), days = new Set(tx().map(x => x.d)); let n = 0, broke = false;
    for (let d = c.start; d <= end && d <= t; d = addDays(d, 1)) { if (days.has(d)) n++; else if (d < t) broke = true; }
    return { pc: n / c.days * 100, done: n >= c.days, fail: broke, note: n + ' of ' + c.days + ' days', over: t > end };
  }
  function challengesHtml(manage) {
    const L = listOf('challenges').filter(c => manage || !chState(c).over || chState(c).done && !LS.get('kibubu-chseen', {})[c.id]);
    if (!L.length) return manage ? '<p>No challenges yet. Pick one and do it together.</p>' : '';
    return L.map(c => { const s = chState(c); return '<div class="fx-ch"><b>' + esc(CH[c.kind].desc(c)) + (s.done ? '<span class="fx-done">done!</span>' : s.fail ? '<span class="fx-fail">missed</span>' : '') + '</b><div class="fx-bar"><u style="width:' + s.pc + '%;' + (s.fail ? 'background:var(--mute)' : s.done ? 'background:#2e9e5b' : '') + '"></u></div><small>' + esc(s.note) + '</small>' + (manage && canEdit(c) ? ' <button class="linkish" data-d="' + c.id + '" style="min-height:auto;font-size:13px">Remove</button>' : '') + '</div>'; }).join('');
  }
  function celebrate() {
    const seen = LS.get('kibubu-chseen', {}); let any = false;
    listOf('challenges').forEach(c => { if (!seen[c.id] && chState(c).done) { seen[c.id] = 1; any = c; } });
    if (any) { LS.set('kibubu-chseen', seen); K.burst('Income'); K.toast('Challenge complete: ' + CH[any.kind].desc(any) + ' 🎉'); }
  }
  function challengesManager() {
    K.dialog('<h3>Family challenges</h3><div>' + challengesHtml(true) + '</div><div class="btns"><button class="btn red" id="ch-add">+ New challenge</button><button class="btn ghost" id="ch-x">Close</button></div>', close => {
      $('ch-x').onclick = close;
      $('dlgbox').querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { await saveList('challenges', listOf('challenges').filter(x => x.id !== b.dataset.d)); challengesManager(); });
      $('ch-add').onclick = () => {
        const ym = ymOf(today());
        K.dialog('<h3>New challenge</h3><div class="fx-form"><label for="cf-k">Challenge</label><select id="cf-k">' + Object.entries(CH).map(([k, v]) => opt(k, 'nospend', v.label)).join('') + '</select>' +
          '<label for="cf-c">Category</label><select id="cf-c">' + catsOf('Expenses').map(c => opt(c, 'Treat Eating Out')).join('') + '</select>' +
          '<div class="fx-two"><div><label for="cf-n">Days</label><input id="cf-n" type="number" value="7" min="2" max="60"></div><div><label for="cf-a">Amount (KES)</label><input id="cf-a" type="number" inputmode="decimal" value="5000"></div></div>' +
          '<label for="cf-s">Starts</label><input id="cf-s" type="date" value="' + today() + '"></div><div class="btns"><button class="btn red" id="cf-y">Start it</button><button class="btn ghost" id="cf-x">Back</button></div>', () => {
          $('cf-x').onclick = challengesManager;
          $('cf-y').onclick = async () => {
            const k = $('cf-k').value, s0 = $('cf-s').value || today();
            const c = { id: uid(), kind: k, cat: $('cf-c').value, days: Math.max(2, +$('cf-n').value || 7), amt: +$('cf-a').value || 0, start: s0, ym: ymOf(s0), by: S().who };
            await saveList('challenges', listOf('challenges').concat(c)); challengesManager(); K.toast('Challenge on. You\'ve got this!');
          };
        });
      };
    });
  }

  /* =====================================================================
     8. FIX A BALANCE
     ===================================================================== */
  function reconcile(acct) {
    const cur = balances()[acct] || 0;
    K.dialog('<h3>' + esc(acct) + '</h3><p>Kibubu balance: <b>' + money(cur) + '</b>. Type what the account really holds now, and Kibubu logs the difference as a balance correction.</p><div class="fx-form"><label for="rx-a">Real balance now (KES)</label><input id="rx-a" type="number" inputmode="decimal" value="' + Math.round(cur * 100) / 100 + '"></div><p id="rx-d" style="font-weight:700"></p><div class="btns"><button class="btn red" id="rx-y">Fix balance</button><button class="btn ghost" id="rx-x">Cancel</button></div>', close => {
      const upd = () => { const d = (+$('rx-a').value || 0) - cur; $('rx-d').textContent = Math.abs(d) < .005 ? 'No change.' : (d > 0 ? 'Adds ' : 'Takes off ') + money(Math.abs(d)); };
      $('rx-a').oninput = upd; upd(); $('rx-x').onclick = close;
      $('rx-y').onclick = async () => {
        const real = +$('rx-a').value || 0, d = Math.round((real - cur) * 100) / 100; if (Math.abs(d) < .005) { close(); return; }
        await K.addEntry({ type: 'Savings', cat: acct, amt: String(Math.abs(d)), sign: d > 0 ? 1 : -1, acct: '', note: 'Balance correction' });
        close(); K.sfx && K.sfx('save'); K.toast(acct + ' is now ' + money(real)); K.render();
      };
    });
  }
  document.addEventListener('click', e => { const r = e.target.closest('#svpanel [data-acct]'); if (r) { $('svpanel').hidden = true; reconcile(r.dataset.acct); } });

  /* =====================================================================
     4. MONTHLY REPORT
     ===================================================================== */
  function reportText(ym) {
    const sumT = T => Object.values(K.agg(ym, T)).reduce((a, b) => a + b, 0), planT = T => Object.values(K.planOf(ym, T)).reduce((a, b) => a + b, 0);
    const inc = sumT('Income'), exp = sumT('Expenses'), sav = sumT('Savings'), pe = planT('Expenses'), pi = planT('Income'), ps = planT('Savings');
    const top = Object.entries(K.agg(ym, 'Expenses')).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const M = mains().filter(t => ymOf(t.d) === ym), who = {};
    M.forEach(t => { who[t.by] = who[t.by] || { n: 0, sp: 0 }; who[t.by].n++; if (t.type === 'Expenses') who[t.by].sp += t.amt; });
    const big = M.filter(t => t.type === 'Expenses').sort((a, b) => b.amt - a.amt)[0];
    const L = ['🐷 Kibubu family report · ' + K.monthName(ym), '',
      'Income: ' + money(inc) + (pi ? ' (plan ' + money(pi) + ')' : ''),
      'Spent: ' + money(exp) + (pe ? ' (plan ' + money(pe) + ', ' + (exp <= pe ? money(pe - exp) + ' under' : money(exp - pe) + ' over') + ')' : ''),
      'Saved: ' + money(sav) + (ps ? ' (target ' + money(ps) + ')' : ''), 'Left over: ' + money(inc - exp - sav), '', 'Top spending:'];
    top.forEach(([c, a], i) => L.push((i + 1) + '. ' + c + ' ' + money(a)));
    if (big) L.push('', 'Biggest single expense: ' + big.cat + ' ' + money(big.amt) + ' on ' + nice(big.d));
    const ws = Object.entries(who); if (ws.length) { L.push('', 'Logged in Kibubu:'); ws.forEach(([w, v]) => L.push('• ' + K.PEOPLE[w].name + ': ' + v.n + (v.n === 1 ? ' entry, ' : ' entries, ') + money(v.sp) + ' spent')); }
    const G = listOf('goals'); if (G.length) { L.push('', 'Goals:'); G.forEach(g => { const s = goalState(g); L.push('• ' + g.name + ': ' + Math.round(s.pc) + '% (' + money(s.cur) + ' of ' + money(g.target) + ')'); }); }
    const C = listOf('challenges').filter(c => c.ym === ym || ymOf(c.start) === ym); if (C.length) { L.push('', 'Challenges:'); C.forEach(c => { const s = chState(c); L.push('• ' + CH[c.kind].desc(c) + ': ' + (s.done ? 'done ✅' : s.fail ? 'missed' : 'in progress')); }); }
    return L.join('\n');
  }
  function reportDialog(ym) {
    ym = ym || (new Date().getDate() <= 5 ? prevYm(ymOf(today())) : ymOf(today()));
    const txt = reportText(ym);
    K.dialog('<div class="fx-report"><h3>' + esc(K.monthName(ym)) + ' report</h3><div style="display:flex;gap:8px;margin-bottom:8px"><button class="chip" id="rp-p">‹ Earlier</button><button class="chip" id="rp-n">Later ›</button></div><pre style="white-space:pre-wrap;font-family:inherit;font-size:15px;line-height:1.5;margin:0;background:var(--card);padding:14px;border-radius:16px">' + esc(txt) + '</pre></div><div class="btns"><button class="btn red" id="rp-s">Share on WhatsApp</button><button class="btn ghost" id="rp-c">Copy</button><button class="btn ghost" id="rp-x">Close</button></div>', close => {
      $('rp-x').onclick = close;
      $('rp-p').onclick = () => reportDialog(prevYm(ym));
      $('rp-n').onclick = () => { const [y, m] = ym.split('-').map(Number); reportDialog(m === 12 ? (y + 1) + '-01' : y + '-' + pad2(m + 1)); };
      $('rp-c').onclick = async () => { try { await navigator.clipboard.writeText(txt); K.toast('Copied'); } catch (e) { K.toast('Could not copy here'); } };
      $('rp-s').onclick = async () => { if (navigator.share) { try { await navigator.share({ text: txt }); return; } catch (e) { if (e && e.name === 'AbortError') return; } } window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); };
    });
  }

  /* =====================================================================
     14. MEAL PLAN
     ===================================================================== */
  let MEALS = null;
  fetch('meals.json').then(r => r.json()).then(j => { MEALS = j; render(); }).catch(() => {});
  function mealsHtml() {
    if (!MEALS) return '';
    const t = today(), days = MEALS.days, keys = Object.keys(days).sort();
    let d = days[t] ? t : keys.find(k => k >= t);
    if (!d) return '';
    const sun = (() => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - x.getDay()); return ds(x); })(), sat = addDays(sun, 6);
    const wk = keys.filter(k => k >= sun && k <= sat), plan = wk.reduce((a, k) => a + days[k].reduce((s, m) => s + m[2], 0), 0);
    const FOOD = ['Supermarket Shopping', 'Soko Shopping', 'Treat Eating Out'];
    const spent = mains().filter(x => x.type === 'Expenses' && FOOD.includes(x.cat) && x.d >= sun && x.d <= sat).reduce((a, x) => a + x.amt, 0);
    const todayTot = days[d].reduce((s, m) => s + m[2], 0);
    return '<div class="fx-card"><h3>' + (d === t ? 'Today\'s meals' : 'Meal plan starts ' + nice(d)) + '<small>' + money(todayTot) + '</small></h3><div class="fx-meal">' + days[d].map(m => '<span>' + esc(m[0]) + '</span><span>' + esc(m[1]) + '</span><span>' + fmt(m[2]) + '</span>').join('') + '</div>' +
      '<p style="margin:10px 0 0;font-size:14px;color:var(--mute)">' + (d === t || wk.includes(t) ? 'This week' : 'Week of ' + nice(sun)) + ': meals planned at <b style="color:var(--ink)">' + money(plan) + '</b> · food spent ' + money(spent) + ' (supermarket, soko, eating out).</p></div>';
  }

  /* =====================================================================
     3. ALERTS (+ due recurring, bills, report ready)
     ===================================================================== */
  function alerts() {
    const A = [], ym = ymOf(today()), plan = K.planOf(ym, 'Expenses'), act = K.agg(ym, 'Expenses');
    Object.keys(plan).forEach(c => { const p = plan[c], a = act[c] || 0; if (p > 0 && a >= .8 * p) A.push({ bad: a > p, i: a > p ? '🔴' : '🟠', t: c + (a > p ? ' is over budget' : ' is at ' + Math.round(a / p * 100) + '% of budget'), s: money(a) + ' of ' + money(p) + ' this month', w: a / p }); });
    A.sort((x, y) => y.w - x.w);
    const R = dueRecurring(3).slice(0, 4).map(o => ({ i: '🔁', bad: o.late, t: o.it.cat + ' ' + money(o.it.amt) + (o.late ? ' was due ' : ' due ') + nice(o.d), s: FREQ[o.it.freq] + (o.it.acct ? ' · ' + o.it.acct : ''), rec: o }));
    const D = listOf('debts').filter(x => x.due && x.total - paid(x) > 0 && x.due <= addDays(today(), 7)).map(x => ({ i: '🧾', bad: x.due < today(), t: x.name + ': ' + money(x.total - paid(x)) + (x.due < today() ? ' overdue since ' : ' due ') + nice(x.due), s: x.dir === 'owed' ? 'Someone owes us' : 'To pay', debt: x }));
    const out = [...R, ...D, ...A.slice(0, 4)];
    if (new Date().getDate() <= 5) out.push({ i: '📊', t: K.monthName(prevYm(ym)) + ' report is ready', s: 'Share it with the family', report: 1 });
    return out;
  }
  function homeHtml() {
    const al = alerts();
    const tools = '<div class="fx-tools" role="group" aria-label="Plan tools"><button data-tool="rec"><span>🔁</span>Recurring</button><button data-tool="goals"><span>🎯</span>Goals</button><button data-tool="debts"><span>🧾</span>Bills & debts</button><button data-tool="ch"><span>🏆</span>Challenges</button><button data-tool="report"><span>📊</span>Report</button><button data-tool="sms"><span>📩</span>M-Pesa SMS</button><button data-tool="stmt"><span>🧾</span>Statement check</button></div>';
    const alHtml = al.length ? '<div class="fx-card"><h3>Heads up<small>' + al.length + '</small></h3>' + al.map((a, i) => '<div class="fx-al' + (a.bad ? ' bad' : '') + '"><i>' + a.i + '</i><div class="x"><b>' + esc(a.t) + '</b><small>' + esc(a.s) + '</small></div>' + (a.rec ? '<div class="go"><button data-rl="' + i + '">Log</button></div>' : a.debt ? '<div class="go"><button data-dp="' + i + '">Pay</button></div>' : a.report ? '<div class="go"><button data-rp="1">Open</button></div>' : '') + '</div>').join('') + '</div>' : '';
    const ch = challengesHtml(false), gl = (window.KM ? KM.goals() : listOf('goals')).length ? '<div class="fx-card"><h3>Goals<small><button class="linkish" data-tool="goals" style="min-height:auto">Manage</button></small></h3>' + goalsHtml(false) + '</div>' : '';
    return { html: mqHtml() + tools + alHtml + (ch ? '<div class="fx-card"><h3>Challenges</h3>' + ch + '</div>' : '') + mealsHtml(), al, gl };
  }
  function trendsHtml() {
    const T = S().budType || 'Expenses', ym = S().month, yms = []; let x = ym; for (let i = 0; i < 6; i++) { yms.unshift(x); x = prevYm(x); }
    const data = yms.map(m => K.agg(m, T)), cur = data[5], prev = data[4];
    const cats = Object.keys(cur).filter(c => cur[c]).sort((a, b) => cur[b] - cur[a]).slice(0, 8);
    if (!cats.length) return '';
    return '<h2 class="sec">Trends · last 6 months</h2>' + cats.map(c => {
      const v = data.map(d => d[c] || 0), mx = Math.max(...v, 1), p = prev[c] || 0, ch = p ? (cur[c] - p) / p * 100 : null;
      const up = T === 'Expenses' ? ch > 0 : ch < 0;
      const bars = v.map((a, i) => '<rect x="' + (i * 14) + '" y="' + (28 - a / mx * 26) + '" width="10" height="' + Math.max(1, a / mx * 26) + '" rx="2" fill="' + (i === 5 ? 'var(--red)' : 'var(--mute)') + '" opacity="' + (i === 5 ? 1 : .45) + '"/>').join('');
      return '<div class="fx-tr"><span><b>' + esc(c) + '</b><br><small style="color:var(--mute)">' + money(cur[c]) + '</small></span><span class="' + (ch == null ? '' : up ? 'up' : 'dn') + '">' + (ch == null ? 'new' : (ch > 0 ? '▲ ' : '▼ ') + Math.abs(Math.round(ch)) + '%') + '</span><svg viewBox="0 0 84 28" aria-hidden="true">' + bars + '</svg></div>';
    }).join('') + '<p style="font-size:12px;color:var(--mute)">Compared with ' + K.monthName(yms[4]) + '. Bars show each month from ' + K.monthName(yms[0]) + '.</p>';
  }

  /* =====================================================================
     10. HISTORY FILTERS
     ===================================================================== */
  const HF = { acct: '', per: 'month', from: '', to: '', min: '', max: '' };
  function hfHtml() {
    return '<div class="fx-hf"><div class="r"><select id="hf-a" aria-label="Account">' + opt('', HF.acct, 'Any account') + K.ACCTS().map(a => opt(a, HF.acct)).join('') + '</select><select id="hf-p" aria-label="Period">' + [['month', 'Month at the top'], ['year', 'That whole year'], ['all', 'All time'], ['custom', 'Pick dates…']].map(([k, v]) => opt(k, HF.per, v)).join('') + '</select></div>' +
      (HF.per === 'custom' ? '<div class="r"><input id="hf-f" type="date" value="' + HF.from + '" aria-label="From"><input id="hf-t" type="date" value="' + HF.to + '" aria-label="To"></div>' : '') +
      '<div class="r"><input id="hf-min" type="number" inputmode="decimal" placeholder="Min KES" value="' + HF.min + '"><input id="hf-max" type="number" inputmode="decimal" placeholder="Max KES" value="' + HF.max + '"></div></div>';
  }
  function bindHf() {
    const ch = () => { HF.acct = $('hf-a').value; HF.per = $('hf-p').value; HF.from = $('hf-f') ? $('hf-f').value : ''; HF.to = $('hf-t') ? $('hf-t').value : ''; HF.min = $('hf-min').value; HF.max = $('hf-max').value; hfDrawn = ''; K.render(); };
    ['hf-a', 'hf-p', 'hf-f', 'hf-t'].forEach(i => { if ($(i)) $(i).onchange = ch; });
    ['hf-min', 'hf-max'].forEach(i => { $(i).onchange = ch; });
  }
  let hfDrawn = '';
  function histMatch(t) {
    if (HF.acct && t.cat !== HF.acct && ((K.linkOf(t.id) || {}).cat !== HF.acct)) return false;
    const ym = S().month;
    if (HF.per === 'month' && ymOf(t.d) !== ym) return false;
    if (HF.per === 'year' && t.d.slice(0, 4) !== ym.slice(0, 4)) return false;
    if (HF.per === 'custom' && ((HF.from && t.d < HF.from) || (HF.to && t.d > HF.to))) return false;
    const a = Math.abs(t.amt);
    if (HF.min !== '' && a < +HF.min) return false;
    if (HF.max !== '' && a > +HF.max) return false;
    return true;
  }

  /* =====================================================================
     RENDER + HOOKS
     ===================================================================== */
  let lastAlerts = [];
  function render() {
    if (!S().who) return;
    const tab = S().tab;
    if (tab === 'home' && $('fx-home')) {
      const h = homeHtml(); lastAlerts = h.al;
      $('fx-home').innerHTML = h.html;
      $('fx-home').querySelectorAll('[data-rl]').forEach(b => b.onclick = () => { const a = lastAlerts[+b.dataset.rl]; logRecurring(a.rec.it, a.rec.d); });
      $('fx-home').querySelectorAll('[data-dp]').forEach(b => b.onclick = () => payForm(lastAlerts[+b.dataset.dp].debt));
      $('fx-home').querySelectorAll('[data-rp]').forEach(b => b.onclick = () => reportDialog());
      celebrate();
    }
    if (tab === 'budget' && $('fx-trends')) $('fx-trends').innerHTML = trendsHtml();
    if (tab === 'savings' && $('fx-goals')) { const g = goalsHtml(false); $('fx-goals').innerHTML = '<div class="fx-card"><h3>Goals<small><button class="linkish" data-tool="goals" style="min-height:auto">' + (g ? 'Manage' : '+ Set a goal') + '</button></small></h3>' + (g || '<p style="margin:0;color:var(--mute)">Give your savings a target and a deadline. Kibubu tells you how much to put away each month.</p>') + '</div>'; }
    if (tab === 'history' && $('fx-hfilter')) { const key = JSON.stringify(HF); if (hfDrawn !== key) { $('fx-hfilter').innerHTML = hfHtml(); bindHf(); hfDrawn = key; } }
    if (tab === 'me' && $('fx-me') && !$('fx-me').innerHTML) $('fx-me').innerHTML = '<div class="card"><h3>Plan tools</h3><div class="fx-tools" style="padding-bottom:4px"><button data-tool="rec"><span>🔁</span>Recurring</button><button data-tool="goals"><span>🎯</span>Goals</button><button data-tool="debts"><span>🧾</span>Bills & debts</button><button data-tool="ch"><span>🏆</span>Challenges</button><button data-tool="report"><span>📊</span>Report</button><button data-tool="sms"><span>📩</span>M-Pesa SMS</button><button data-tool="stmt"><span>🧾</span>Statement check</button></div></div>';
    const ids = new Set(rcIds()); Object.keys(S().set || {}).forEach(k => { if (k.startsWith('rc:')) { const id = k.slice(3), m = rcMeta(id); if (m && !m.del) ids.add(id); else if (m && m.del && !rcQ().some(x => x.id === id)) { ids.delete(id); if (rcIds().includes(id)) rcDelLocal(id); } } });
    document.querySelectorAll('.tx[data-id]').forEach(r => { const o = r.querySelector('.rc'); if (o && !ids.has(r.dataset.id)) o.remove(); if (ids.has(r.dataset.id) && !r.querySelector('.rc')) { const b = r.querySelector('.t b'); if (b) b.insertAdjacentHTML('beforeend', '<span class="rc" role="button" tabindex="0" title="View receipt" aria-label="View receipt" style="cursor:pointer;padding:0 4px">📎</span>'); } });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-tool]'); if (!b) return;
    ({ rec: recurringManager, goals: () => window.KM ? KM.open('goals') : goalsManager(), debts: debtsManager, ch: challengesManager, report: () => reportDialog(), calc: () => window.KC && KC.open(), stmt: () => window.KH && KH.statement(), sms: () => { K.openNew({}); setTimeout(() => smsDialog(''), 250); } })[b.dataset.tool]();
  });

  const feeCat = () => catsOf('Expenses').find(c => /transaction charges/i.test(c)) || catsOf('Expenses').find(c => /charge|fee/i.test(c)) || 'Transaction Charges';
  async function afterSave(id, D) {
    if (D && D.receiptTouched) { if (D.receipt) await rcPut(id, D.receipt); else if (D.receiptRemoved) await rcDel(id); }
    if (D && D.smsParty && D.cat) { const L = LS.get('kibubu-smscat', {}); L[D.smsParty] = { type: D.type === 'Income' ? 'Income' : 'Expenses', cat: D.cat, acct: D.acct || '' }; LS.set('kibubu-smscat', L); }
    if (D && D.cat && D.note && !D.smsParty && (D.type === 'Expenses' || D.type === 'Income')) { const k = noteKey(D.note); if (k) { const N = LS.get('kibubu-notecat', {}); N[D.type + '|' + k] = { cat: D.cat, acct: D.acct || '' }; LS.set('kibubu-notecat', N); } }
    if (D && D.smsGrp && id) rememberGroup(id, D);
    if (D && D.smsId) { [].concat(D.smsId).forEach(id => markMq(id, 'logged')); if (mqParsed().length) setTimeout(() => smsReview(), 900); }
    if (D && D.smsFee > 0 && (!S().editId || D.smsMergeOf)) {   // 35.3: the M-Pesa transaction cost is its own expense, taken from the same account
      await K.addEntry({ type: 'Expenses', cat: feeCat(), amt: String(D.smsFee), d: D.d, acct: D.acct || mpesaAcct(), note: 'Transaction cost' + (D.note ? ' · ' + D.note.replace(/^\d+ × /, '') : D.cat ? ' · ' + D.cat : ''), story: D.feeEst ? 'Estimated M-Pesa fee for ' + id : '' });
      D.smsFeeDone = D.smsFee;
    }
  }

  /* ---------- smart defaults: a note you have used before picks its category and account ---------- */
  const noteKey = n => String(n || '').toLowerCase().replace(/m-pesa \w+/g, '').replace(/[^a-z ]/g, ' ').replace(/\s+/g, ' ').trim().split(' ').slice(0, 2).join(' ');
  document.addEventListener('change', e => {
    if (!e.target || e.target.id !== 'fnote') return;
    const D = S().draft; if (!D || D.cat || S().editId || !(D.type === 'Expenses' || D.type === 'Income')) return;
    const hit = LS.get('kibubu-notecat', {})[D.type + '|' + noteKey(e.target.value)]; if (!hit) return;
    const chip = [...document.querySelectorAll('#cats [data-c]')].find(b => b.dataset.c === hit.cat);
    if (chip) { chip.click(); if (hit.acct) { const a = [...document.querySelectorAll('#accts [data-a]')].find(b => b.dataset.a === hit.acct); if (a) a.click(); } K.toast('Picked ' + hit.cat + ', like last time'); }
  });

  /* ---------- automatic M-Pesa: messages forwarded by MacroDroid wait here for a quick check ---------- */
  const MQL = 'kibubu-mq-local';
  const mqLocal = () => LS.get(MQL, []);
  const mq = () => mqLocal().concat(window.KibubuGo ? KibubuGo.Cloud.smsQueue() : []);
  const mqMore = () => { try { const q = window.KibubuGo ? KibubuGo.Cloud.smsQueue().length : 0, t = window.KibubuGo && KibubuGo.Cloud.smsTotal ? KibubuGo.Cloud.smsTotal() : 0; return Math.max(0, t - q); } catch (e) { return 0; } };
  function markMq(id, status) {
    if (String(id).startsWith('L')) { LS.set(MQL, mqLocal().filter(x => x.id !== id)); try { window.KS && KS.edgeBadge(); } catch (e) {} }
    else if (window.KibubuGo) KibubuGo.Cloud.smsMark(id, status);
  }
  /* 29.3: remember what was deleted (per person, synced), so a later copy is caught */
  const delKey = () => 'mqdel:' + S().who;
  const delMap = () => ((S().set || {})[delKey()] || {}).v || {};
  function rememberDeleted(list) {
    const m = Object.assign({}, delMap()); let n = 0;
    list.forEach(x => { (x.p && (x.p.codes || (x.p.code ? [x.p.code] : [])) || []).forEach(c => { m[c] = { at: Date.now(), line: mqLine(x.p) }; n++; }); });
    if (!n) return; const keys = Object.keys(m).sort((a, b) => m[b].at - m[a].at).slice(0, 300), out = {}; keys.forEach(k => out[k] = m[k]);
    K.setSetting(delKey(), out);
  }
  function parkLocal(text, p) {
    LS.set(MQL, mqLocal().concat([{ id: 'L' + Date.now().toString(36), text, at: Date.now(), local: true }]));
    render(); try { window.KS && KS.edgeBadge(); } catch (e) {}
    K.toast('Parked: ' + mqLine(p) + '. It waits in M-Pesa on hold.');
  }
  /* 29.5: several M-Pesa messages shared together → split, park the new ones, report the rest */
  function splitMpesa(text) {
    const t = String(text || ''), re = /\b[A-Z0-9]{10}\s+(?:Confirmed|confirmed)|Please NEVER share/g, idx = []; let m;
    while ((m = re.exec(t))) idx.push(m.index);
    if (idx.length < 2) return [t];
    return idx.map((i, k) => t.slice(i, k + 1 < idx.length ? idx[k + 1] : undefined).trim());
  }
  function intakeMany(text, opt) {
    opt = opt || {}; const parts = splitMpesa(text); if (parts.length < 2 && !opt.bulk) return intake(text);
    const seen = new Set(), waiting = new Set(mqParsed().map(x => x.p.code).filter(Boolean)), dm = delMap();
    const R = { parked: [], approved: [], parked0: [], deleted: [], unread: 0, repeat: 0, old: 0 };
    parts.forEach(txt => {
      const p = parseAny(txt); if (!p) { if (window.KM && KM.parseFuliza(txt)) R.fz = (R.fz || 0) + 1; else R.unread++; return; }
      if (opt.from && p.d && p.d < opt.from) { R.old++; return; }
      if (p.code && seen.has(p.code)) { R.repeat++; return; } if (p.code) seen.add(p.code);
      if (p.code && tx().some(t => (t.note || '').includes(p.code))) R.approved.push(p);
      else if (p.code && waiting.has(p.code)) R.parked0.push(p);
      else if (p.code && dm[p.code]) R.deleted.push({ p, txt });
      else R.parked.push({ p, txt });
    });
    const park = list => { if (!list.length) return; const base = Date.now(); LS.set(MQL, mqLocal().concat(list.map((x, i) => ({ id: 'L' + (base + i).toString(36), text: x.txt, at: base, local: true })))); render(); try { window.KS && KS.edgeBadge(); } catch (e) {} };
    park(R.parked);
    const li = (arr, f) => '<div class="fx-mql">' + arr.slice(0, 15).map(x => '<div class="fx-al"><div class="x"><b>' + esc(mqLine(f(x))) + '</b><small>' + esc(f(x).code || '') + ' · ' + esc(f(x).d) + '</small></div></div>').join('') + (arr.length > 15 ? '<p style="margin:6px 0 0;color:var(--mute);font-size:13px">+ ' + (arr.length - 15) + ' more</p>' : '') + '</div>';
    const sec = (title, arr, f) => arr.length ? '<p style="margin:10px 0 4px;font-weight:700">' + title + ' (' + arr.length + ')</p>' + li(arr, f) : '';
    const total = R.parked.length + R.approved.length + R.parked0.length + R.deleted.length;
    K.dialog('<h3>' + total + ' M-Pesa messages</h3><p>' + (R.parked.length ? '<b>' + R.parked.length + ' parked</b> in M-Pesa on hold for you to review. ' : 'Nothing new to park. ') + 'Nothing was logged yet.</p>'
      + sec('Parked now', R.parked, x => x.p) + sec('Already approved, skipped', R.approved, x => x) + sec('Already parked, skipped', R.parked0, x => x)
      + sec('Previously deleted', R.deleted, x => x.p)
      + (R.unread || R.repeat || R.old || R.fz ? '<p style="font-size:13px;color:var(--mute)">' + [R.fz ? R.fz + ' Fuliza update' + (R.fz > 1 ? 's' : '') + ' noted in Money plan' : '', R.old ? R.old + ' older than ' + esc(opt.from) + ', left out' : '', R.unread ? R.unread + ' part' + (R.unread > 1 ? 's' : '') + ' did not look like M-Pesa' : '', R.repeat ? R.repeat + ' repeated' : ''].filter(Boolean).join(' · ') + '.</p>' : '')
      + '<div class="btns">' + (R.deleted.length ? '<button class="btn ghost" id="im-pd">Park deleted ones too</button><button class="btn ghost" id="im-kd">Keep deleted</button>' : '') + (R.parked.length ? '<button class="btn red" id="im-rv">Review now</button>' : '') + '<button class="btn ghost" id="im-ok">' + (R.parked.length ? 'Later' : 'OK') + '</button></div>', c => {
      $('im-ok').onclick = c; if ($('im-rv')) $('im-rv').onclick = () => { c(); smsReview(); };
      if ($('im-pd')) $('im-pd').onclick = () => { const m = Object.assign({}, delMap()); R.deleted.forEach(x => delete m[x.p.code]); K.setSetting(delKey(), m); park(R.deleted); c(); K.toast('Parked ' + R.deleted.length + ' previously deleted'); };
      if ($('im-kd')) $('im-kd').onclick = () => { c(); K.toast('Kept deleted'); };
    });
  }
  /* 29.6: Import several M-Pesa messages from inside Kibubu: paste many, or load an SMS backup file */
  function smsFromFile(name, txt) {
    if (/\.xml$/i.test(name) || /^\s*<\?xml|<smses/i.test(txt)) {
      try {
        const doc = new DOMParser().parseFromString(txt, 'text/xml'), out = [];
        doc.querySelectorAll('sms').forEach(n => { const a = (n.getAttribute('address') || '').toUpperCase(), b = n.getAttribute('body') || ''; if (/MPESA|M-PESA/.test(a) || /Confirmed/i.test(b) && /Ksh/i.test(b) || /MPESA transfer of KES/i.test(b)) out.push(b); });
        return out.join('\n\n');
      } catch (e) { return txt; }
    }
    if (/\.json$/i.test(name)) { try { const j = JSON.parse(txt), arr = Array.isArray(j) ? j : (j.messages || j.sms || []); return arr.map(x => typeof x === 'string' ? x : (x.body || x.text || x.message || '')).join('\n\n'); } catch (e) { return txt; } }
    return txt;
  }
  function importDialog() {
    const ym = K.todayStr().slice(0, 7) + '-01';
    K.dialog('<h3>Import M-Pesa messages</h3><p>Paste as many M-Pesa messages as you like, or load an SMS backup file. Kibubu picks out the M-Pesa ones and parks them in M-Pesa on hold for you to review. Nothing is logged until you approve.</p>'
      + '<div class="fx-form"><textarea id="im-t" placeholder="Paste M-Pesa messages here (one after another is fine)" style="min-height:150px"></textarea>'
      + '<div class="btns" style="margin:6px 0"><button class="btn ghost" id="im-paste">Paste</button><button class="btn ghost" id="im-file">Load a backup file</button><input type="file" id="im-f" accept=".xml,.txt,.csv,.json,text/*" hidden></div>'
      + '<label style="font-weight:600;font-size:14px">Only messages from<input id="im-from" type="date" class="dlg-in" value="' + ym + '"></label>'
      + '<p id="im-info" style="font-size:13px;color:var(--mute);margin:6px 0 0"></p><p class="err" id="im-e"></p></div>'
      + '<div class="btns"><button class="btn red" id="im-go">Park them</button><button class="btn ghost" id="im-x">Cancel</button></div>', close => {
      const info = () => { const n = splitMpesa($('im-t').value).filter(x => parseAny(x)).length; $('im-info').textContent = n ? n + ' M-Pesa message' + (n > 1 ? 's' : '') + ' found' : ''; };
      $('im-t').addEventListener('input', info);
      $('im-x').onclick = close;
      $('im-paste').onclick = async () => { try { const t = await navigator.clipboard.readText(); $('im-t').value = ($('im-t').value ? $('im-t').value + '\n\n' : '') + t; info(); } catch (e) { $('im-e').textContent = 'Long-press the box and choose Paste.'; } };
      $('im-file').onclick = () => $('im-f').click();
      $('im-f').onchange = async () => { const f = $('im-f').files[0]; if (!f) return; try { const t = smsFromFile(f.name, await f.text()); $('im-t').value = ($('im-t').value ? $('im-t').value + '\n\n' : '') + t; info(); $('im-e').textContent = ''; } catch (e) { $('im-e').textContent = 'Could not read that file.'; } };
      $('im-go').onclick = () => { const t = $('im-t').value; if (!splitMpesa(t).some(x => parseAny(x))) { $('im-e').textContent = 'No M-Pesa messages found. They should mention Ksh and Confirmed.'; return; } const from = $('im-from').value || ''; close(); intakeMany(t, { bulk: true, from }); };
    });
  }
  /* 30.1: one phone notification that mirrors M-Pesa on hold: updated when it changes, cleared when it is empty */
  let notifSig = null;
  async function mqNotif() {
    try { await matchIntents(); } catch (e) {}   // 35.9
    try {
      if (!('serviceWorker' in navigator) || typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const L = mqParsed(), sig = L.map(x => [].concat(x.m.ids || x.m.id).join('+')).join(',');
      if (sig === notifSig) return; const prev = notifSig; notifSig = sig;
      const reg = await navigator.serviceWorker.ready, shown = await reg.getNotifications({ tag: 'kibubu-mpesa' });
      if (!L.length) { shown.forEach(n => n.close()); return; }
      const grew = prev !== null && L.length > (prev ? prev.split(',').length : 0);
      const n = L.length, top = L.slice(-3).reverse().map(x => mqLine(x.p));
      const title = n === 1 ? mqLine(L[0].p).replace(/^[−+⇄] /, '') : n + ' M-Pesa moves are waiting';
      const body = (n === 1 ? 'Parked and waiting for your nod. Approve or delete in Kibubu.' : top.join('\n') + (n > 3 ? '\n+ ' + (n - 3) + ' more' : '') + '\nApprove or delete in Kibubu.');
      if (!grew && !shown.length && prev !== null) return;          // you swiped it away and nothing new came in
      await reg.showNotification(title, { body, tag: 'kibubu-mpesa', icon: 'icon-192.png', badge: 'badge-96.png', requireInteraction: true, renotify: grew, silent: !grew,
        data: { url: './?smsq=1', kind: 'mpesa' }, actions: [{ action: 'open', title: 'Review' }] });
    } catch (e) {}
  }
  const whenTxt = ms => new Date(ms).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  /* one front door for an M-Pesa SMS you share or paste */
  function intake(text) {
    const rb = window.KM && KM.parseRentBill(text);
    if (rb) {   // 35.7: the landlord's monthly bill
      const sp = KM.rentBillSplit(rb.total);
      if (sp.high) return K.dialog('<h3>Rent bill: KES ' + fmt(rb.total) + '</h3><p>With rent fixed at KES ' + fmt(sp.rent) + ', water would be <b>KES ' + fmt(sp.water) + '</b>. That is much higher than usual (about KES ' + fmt(sp.usual) + ').</p><p>Is it all water, or does the bill include something else?</p><div class="btns"><button class="btn red" id="rb-w">Yes, it is all water</button><button class="btn ghost" id="rb-r">Count the extra as Rent</button><button class="btn ghost" id="rb-n">Not now</button></div>', c => {
        $('rb-n').onclick = c;
        $('rb-w').onclick = () => { c(); KM.applyRentBill(rb.total, false); K.toast('Got it: Rent ' + fmt(sp.rent) + ' + Water ' + fmt(sp.water)); };
        $('rb-r').onclick = () => { c(); const r = KM.applyRentBill(rb.total, true); K.toast('Got it: Rent ' + fmt(r.rent) + ' + Water ' + fmt(r.water)); };
      });
      return K.dialog('<h3>Rent bill: KES ' + fmt(rb.total) + '</h3><p>That is <b>Rent KES ' + fmt(sp.rent) + '</b> + <b>Water KES ' + fmt(sp.water) + '</b>, due by the 5th (a 10% penalty after that).</p><p>Use these amounts for this month’s reminders? When you pay the Bank of Baroda paybill, Kibubu splits the payment the same way.</p><div class="btns"><button class="btn red" id="rb-y">Use these amounts</button><button class="btn ghost" id="rb-n">Not now</button></div>', c => {
        $('rb-n').onclick = c; $('rb-y').onclick = () => { c(); KM.applyRentBill(rb.total); K.toast('Got it: Rent ' + fmt(sp.rent) + ' + Water ' + fmt(sp.water) + ' this month'); };
      });
    }
    const p = parseAny(text);
    if (!p) { const fz = window.KM && KM.parseFuliza(text); if (fz) { const st = KM.fzState(); return K.dialog('<h3>Fuliza noted</h3><p>' + (fz.fz === 'repay' ? 'Repayment of KES ' + fmt(fz.amt) + ' recorded. ' : '') + (st.out ? 'You now owe KES ' + fmt(st.out) + ' on Fuliza.' : 'Nothing owed on Fuliza now.') + ' Repayments are not new spending, so nothing is added to the tracker.</p><div class="btns"><button class="btn red" id="fz-o">Open Fuliza</button><button class="btn ghost" id="fz-x">OK</button></div>', c => { $('fz-x').onclick = c; $('fz-o').onclick = () => { c(); KM.open('fuliza'); }; }); } return smsDialog(text); }
    const code = p.code, line = esc(mqLine(p)) + (code ? '<br><small style="color:var(--mute)">M-Pesa ' + esc(code) + ' · ' + esc(p.d) + '</small>' : '');
    const done = code && tx().find(t => (t.note || '').includes(code));
    if (done) return K.dialog('<h3>Already approved</h3><p>' + line + '</p><p>This transaction is already in Kibubu: ' + esc(done.cat) + ', KES ' + fmt(Math.abs(done.amt)) + ', ' + esc(done.d) + ', logged by ' + esc((K.PEOPLE[done.by] || {}).name || '') + '. Nothing was added.</p><div class="btns"><button class="btn ghost" id="in-ok">OK</button></div>', c => { $('in-ok').onclick = c; });
    { const hit = intentFor(p); if (hit) return fileIntent(hit, p, null); }   // 35.9: you started this payment in Kibubu
    { const tw = loggedTwin(p); if (tw) return K.dialog('<h3>Already logged?</h3><p>' + line + '</p><p>This looks like <b>' + esc(tw.cat) + (tw.note ? ' · ' + esc(tw.note) : '') + '</b> (KES ' + fmt(Math.abs(tw.amt)) + ', ' + esc(tw.d) + ') that you logged without the M-Pesa code. Link it, so it is not counted twice?' + (p.fee > 0 ? ' The KES ' + fmt(p.fee) + ' transaction cost is added as its own expense.' : '') + '</p><div class="btns"><button class="btn red" id="tw-y">Link to it</button><button class="btn ghost" id="tw-n">It is a different payment</button></div>', c => { $('tw-y').onclick = () => { c(); linkTwin(tw, p, null); }; $('tw-n').onclick = () => { c(); applySms(p); }; }); }
    const parked = code && mqParsed().find(x => x.p.code === code);
    if (parked) return K.dialog('<h3>Already parked</h3><p>' + line + '</p><p>This transaction is already waiting in M-Pesa on hold' + (parked.m.at ? ' since ' + esc(whenTxt(parked.m.at)) : '') + '. Nothing was added.</p><div class="btns"><button class="btn red" id="in-rv">Review now</button><button class="btn ghost" id="in-ok">OK</button></div>', c => { $('in-ok').onclick = c; $('in-rv').onclick = () => { c(); smsReview(); }; });
    const del = code && delMap()[code];
    if (del) return K.dialog('<h3>Previously deleted</h3><p>' + line + '</p><p>You deleted this transaction from M-Pesa on hold on ' + esc(whenTxt(del.at)) + '. Approve it now, or keep it deleted?</p><div class="btns"><button class="btn red" id="in-ap">Approve</button><button class="btn ghost" id="in-dl">Delete</button></div>', c => { $('in-ap').onclick = () => { c(); const m = Object.assign({}, delMap()); delete m[code]; K.setSetting(delKey(), m); applySms(p); }; $('in-dl').onclick = () => { c(); K.toast('Kept deleted. Nothing was added.'); }; });
    K.dialog('<h3>M-Pesa message</h3><p>' + line + '</p><p>Approve it now, or park it to review later? Parked messages wait in M-Pesa on hold, and the side tab blinks until you deal with them.</p><div class="btns"><button class="btn red" id="in-ap">Approve now</button><button class="btn ghost" id="in-pk">Park for later</button><button class="btn ghost" id="in-x">Cancel</button></div>', c => { $('in-x').onclick = c; $('in-ap').onclick = () => { c(); applySms(p); }; $('in-pk').onclick = () => { c(); parkLocal(text, p); }; });
  }
  function mqParsed() {
    const out = [];
    const seen = new Set(), dm = delMap();
    mq().forEach(m => {
      const p = parseAny(m.text);
      if (!p) { markMq(m.id, 'skipped'); return; }
      if (p.code && tx().some(t => (t.note || '').includes(p.code))) { markMq(m.id, 'duplicate'); return; }
      if (p.code && seen.has(p.code)) { markMq(m.id, 'duplicate'); return; }
      if (p.code && !m.local && dm[p.code]) { markMq(m.id, 'skipped'); return; }   // a forwarded copy of something you already deleted
      if (p.code) seen.add(p.code);
      out.push({ m, p });
    });
    // 29.8b: one transfer can send two SMS (the bank's and M-Pesa's). If the codes ever differ, pair them by
    // same person, same amount, within 10 minutes, and keep only the M-Pesa one.
    const mp = out.filter(x => x.p.how === 'From bank'), used = new Set();
    const keep = out.filter(x => {
      if (!(x.p.src === 'bank' && x.p.to === S().who)) return true;
      const twin = mp.find(y => !used.has(y) && Math.abs(y.p.amt - x.p.amt) < 0.01 && Math.abs((y.p.ts || 0) - (x.p.ts || 0)) <= 600e3);
      if (!twin) return true;
      used.add(twin); markMq(x.m.id, 'duplicate'); return false;
    });
    const G = groupHour(keep);
    G.forEach(x => { const mg = findMerge(x.p); if (mg) { x.p.mergeInto = mg.id; x.p.mergeOld = Math.abs(+mg.e.amt); } });
    return G;
  }
  /* 30.0: approved bank ↔ M-Pesa transfers stay open for 1 hour, so later ones can be added to the same entry */
  const grpKey = () => 'mqgrp:' + S().who;
  const grpMap = () => ((S().set || {})[grpKey()] || {}).v || {};
  function findMerge(p) {
    if (!p || !p.grp) return null;
    const t = p.t0 || p.ts || 0, M = grpMap();
    for (const id of Object.keys(M)) {
      const r = M[id]; if (r.grp !== p.grp || t < r.t0 - 60e3 || t - r.t0 > 3600e3) continue;
      const e = tx().find(x => x.id === id); if (!e || e.del || (e.by !== S().who && !S().owner)) continue;
      return { id, e, r };
    }
    return null;
  }
  function rememberGroup(id, D) {
    const M = Object.assign({}, grpMap()), old = D.smsMergeOf ? M[D.smsMergeOf] : null;
    M[id] = { grp: D.smsGrp, t0: old ? old.t0 : D.smsT0, t1: Math.max(old ? old.t1 : 0, D.smsT1 || 0), n: (old ? old.n : 0) + (D.smsN || 1) };
    const keep = Object.keys(M).sort((a, b) => M[b].t0 - M[a].t0).slice(0, 40), out = {}; keep.forEach(k => out[k] = M[k]);
    K.setSetting(grpKey(), out);
  }
  function mergeApprove(p, ids, mg) {
    const e = mg.e, oldCodes = ((e.note || '').match(/M-Pesa ([A-Z0-9, ]+)$/) || [, ''])[1].split(',').map(x => x.trim()).filter(Boolean);
    const codes = oldCodes.concat(p.codes || (p.code ? [p.code] : [])).filter((c, i, a) => c && a.indexOf(c) === i);
    const n = (mg.r.n || 1) + (p.n || 1), add = p.amt;
    K.openSheet(e); const D = K.S.draft;
    D.amt = String(Math.round((Math.abs(+e.amt) + add) * 100) / 100);
    D.note = n + ' × ' + (p.how ? p.how + ' ' : '') + (p.party || '') + ' · M-Pesa ' + codes.join(', ');
    D.smsId = ids; D.smsGrp = p.grp; D.smsT0 = p.t0 || p.ts; D.smsT1 = p.t1 || p.ts; D.smsN = p.n || 1; D.smsMergeOf = mg.id; D.smsFee = p.fee > 0 ? p.fee : 0;
    K.drawSheet();
    K.toast('Adds KES ' + fmt(add) + ' to the transfer you approved earlier. New total KES ' + fmt(+D.amt) + '. Tap Save changes.');
  }
  /* 29.8: small bank ↔ M-Pesa transfers that arrive within 1 hour of the first one become one item */
  function groupHour(list) {
    const res = [], open = {};
    list.slice().sort((a, b) => (a.p.ts || a.m.at || 0) - (b.p.ts || b.m.at || 0)).forEach(x => {
      if (!x.p.grp) { res.push(x); return; }
      const t = x.p.ts || x.m.at || 0, g = open[x.p.grp];
      if (g && t - g.t0 <= 3600e3) { g.items.push(x); return; }
      const ng = { t0: t, items: [x] }; open[x.p.grp] = ng; res.push(ng);
    });
    return res.map(g => {
      if (!g.items) return g;
      if (g.items.length === 1) return g.items[0];
      const it = g.items, f = it[0].p, amt = Math.round(it.reduce((a, x) => a + x.p.amt, 0) * 100) / 100;
      const hm = ms => new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
      return { m: { id: it[0].m.id, ids: it.map(x => x.m.id), at: it[0].m.at, local: it.some(x => x.m.local) }, items: it,
        p: Object.assign({}, f, { t0: it[0].p.ts, t1: it[it.length - 1].p.ts, amt, n: it.length, codes: it.map(x => x.p.code).filter(Boolean), code: f.code, fee: it.reduce((a, x) => a + (x.p.fee || 0), 0), span: hm(it[0].p.ts) + '–' + hm(it[it.length - 1].p.ts) }) };
    });
  }
  const mqLine = p => (p.kind === 'Income' ? '+ ' : p.kind === 'Transfer' ? '⇄ ' : '− ') + 'KES ' + fmt(p.amt) + ' · ' + (p.n > 1 ? p.n + ' × ' : '') + (p.how ? p.how + ' ' : '') + (p.party && p.party !== 'Airtime' ? p.party : p.party || '') + (p.span ? ' (' + p.span + ')' : '');
  function mqHtml() {
    const L = mqParsed(); if (!L.length) return '';
    return '<div class="fx-card fx-mq"><h3>M-Pesa on hold<small>' + L.length + '</small></h3><p style="margin:0 0 10px;color:var(--mute)">Forwarded from your phone. Approve or delete each one.</p>' + L.slice(0, 3).map(x => '<div class="fx-al"><i>📩</i><div class="x"><b>' + esc(mqLine(x.p)) + '</b><small>' + esc(new Date(x.p.d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })) + (x.p.code ? ' · ' + esc(x.p.code) : '') + '</small></div></div>').join('') + '<div class="btns" style="margin-top:8px"><button class="btn red" data-mq="go">Review</button></div></div>';
  }
  /* 37.2: an SMS for money you already logged by hand (no M-Pesa code on it): same amount, within a day, from your
     M-Pesa. M-Pesa on hold offers "Link to it" (adds the code and the transaction cost) instead of logging it twice. */
  const hasCode = n => (String(n || '').match(/\b[A-Z0-9]{10}\b/g) || []).some(c => /\d/.test(c) && /[A-Z]/.test(c));
  function loggedTwin(p, claimed) {
    if (!p || p.src === 'bank' || p.kind !== 'Expenses' || !p.code) return null;
    const own = mpesaAcct(), dd = Date.parse(p.d + 'T12:00:00'); claimed = claimed || new Set();
    return tx().find(t => !K.isLinked(t) && t.type === 'Expenses' && Math.abs(Math.abs(+t.amt) - p.amt) < 0.5 && t.d && Math.abs(Date.parse(t.d + 'T12:00:00') - dd) <= 864e5
      && !hasCode(t.note) && !claimed.has(t.id) && !/transaction (cost|charges)/i.test(t.cat + ' ' + (t.note || ''))
      && (((K.linkOf(t.id) || {}).cat === own) || (!K.linkOf(t.id) && t.by === S().who))) || null;
  }
  async function linkTwin(t, p, mqIds) {
    const data = Object.assign({}, t); delete data.id; delete data.pending;
    data.note = (t.note ? t.note + ' · ' : '') + 'M-Pesa ' + p.code;
    await K.writeTx(t.id, data);
    const leg = K.linkOf(t.id), acct = (leg && leg.cat) || mpesaAcct();
    const est = tx().find(x => (x.story || '').indexOf('Estimated M-Pesa fee for ' + t.id) === 0);   // 37.8: the fee Kibubu estimated when it was typed
    if (est) {
      const el = K.linkOf(est.id);
      if (p.fee > 0) {
        const ed = Object.assign({}, est); delete ed.id; delete ed.pending; ed.amt = p.fee; ed.note = 'Transaction cost · ' + (t.note || t.cat) + ' · M-Pesa ' + p.code; ed.story = '';
        await K.writeTx(est.id, ed);
        if (el) { const ld = Object.assign({}, el); delete ld.id; delete ld.pending; ld.amt = -p.fee; await K.writeTx(el.id, ld); }
      } else { await K.removeTx(est.id, 'No transaction cost on the SMS'); if (el) await K.removeTx(el.id, 'No transaction cost on the SMS'); }
    } else if (p.fee > 0 && !tx().some(x => (x.note || '').includes(p.code) && /transaction (cost|charges)/i.test(x.cat + ' ' + (x.note || ''))))
      await K.addEntry({ type: 'Expenses', cat: feeCat(), amt: String(p.fee), d: t.d, acct, note: 'Transaction cost · ' + (t.note || t.cat) + ' · M-Pesa ' + p.code });
    [].concat(mqIds || []).forEach(id => markMq(id, 'approved'));
    K.toast('Linked to your ' + t.cat + ' entry' + (p.fee > 0 ? ' + KES ' + fmt(p.fee) + ' transaction cost' : '') + ' ✓'); render();
  }
  function smsReview() {
    const L = mqParsed();
    if (!L.length) { K.dialog('<h3>M-Pesa on hold</h3>' + intentsHtml() + '<p>No M-Pesa messages waiting. When your phone forwards an M-Pesa SMS, it waits here until you approve or delete it. Nothing is logged without you.</p><div class="btns"><button class="btn red" id="mq-imp">Import several</button><button class="btn ghost" id="mq-set">Set up forwarding</button><button class="btn ghost" id="mq-t">Test the alert</button><button class="btn ghost" id="mq-c">Close</button></div>', c => { bindIntents(c); $('mq-c').onclick = c; $('mq-imp').onclick = () => { c(); importDialog(); }; $('mq-t').onclick = () => { c(); window.KS && KS.testAlert && KS.testAlert(); K.toast('Test: the side tab blinks and the phone buzzes for 2.5 seconds'); }; $('mq-set').onclick = () => { c(); K.go('me'); setTimeout(() => K.openSet('mpesa'), 80); }; }); render(); return; }
    const more = mqMore();   // 37.1: the server sends 30 at a time, oldest first; say how many follow
    { const claimed = new Set(); L.forEach(x => { const t = loggedTwin(x.p, claimed); if (t) { claimed.add(t.id); x.twin = t; } }); }
    K.dialog('<h3>M-Pesa on hold</h3>' + intentsHtml() + '<p>' + L.length + (L.length === 1 ? ' item is' : ' items are') + ' waiting' + (more ? ', and ' + more + ' more ' + (more === 1 ? 'message comes' : 'messages come') + ' in as you clear these' : '') + '. Nothing is logged until you approve. Approve opens it ready-filled so you can check the category and account, then save. Delete removes it from the queue.</p><div class="fx-mql">' + L.map((x, i) => '<div class="fx-al"><div class="x"><b>' + esc(mqLine(x.p)) + '</b><small>' + esc(x.p.d) + (x.p.fee ? ' · fee KES ' + fmt(x.p.fee) : '') + (x.m.local ? ' · parked by you' : '') + (x.p.n > 1 ? ' · grouped: ' + esc(x.p.codes.join(', ')) : '') + (x.p.mergeInto ? '<br><b style="color:var(--red)">Adds to the KES ' + fmt(x.p.mergeOld) + ' transfer you approved earlier → KES ' + fmt(x.p.mergeOld + x.p.amt) + '</b>' : '') + (x.twin ? '<br><b style="color:var(--red)">Looks already logged: ' + esc(x.twin.cat) + (x.twin.note ? ' · ' + esc(x.twin.note) : '') + ', ' + esc(x.twin.d) + '</b>' : '') + '</small></div><div class="go">' + (x.twin ? '<button data-mk="' + i + '">Link to it</button><button data-ml="' + i + '" class="g">Log again</button>' : '<button data-ml="' + i + '">Approve</button>') + '<button data-ms="' + i + '" class="g">Delete</button></div></div>').join('') + '</div><div class="btns"><button class="btn ghost" id="mq-x">Later</button><button class="btn ghost" id="mq-imp">Import several</button>' + (L.length > 1 ? '<button class="btn ghost" id="mq-all">Delete all</button>' : '') + '</div>', close => { bindIntents(close);
      $('mq-x').onclick = close; $('mq-imp').onclick = () => { close(); importDialog(); };
      if ($('mq-all')) $('mq-all').onclick = () => { close(); K.dialog('<h3>Delete all ' + L.length + '?</h3><p>They will not be logged. The SMS stays on your phone.</p><div class="btns"><button class="btn red" id="mq-ay">Yes, delete all</button><button class="btn ghost" id="mq-an">No</button></div>', c2 => { $('mq-an').onclick = () => { c2(); smsReview(); }; $('mq-ay').onclick = () => { rememberDeleted(L); L.forEach(x => [].concat(x.m.ids || x.m.id).forEach(id => markMq(id, 'skipped'))); c2(); render(); K.toast('Deleted ' + L.length + ' messages'); }; }); };
      document.querySelectorAll('[data-ml]').forEach(b => b.onclick = () => { const x = L[+b.dataset.ml]; close(); applySms(x.p, x.m.ids || x.m.id); });
      document.querySelectorAll('[data-mk]').forEach(b => b.onclick = async () => { const x = L[+b.dataset.mk]; close(); await linkTwin(x.twin, x.p, x.m.ids || x.m.id); if (mqParsed().length) setTimeout(smsReview, 300); });
      document.querySelectorAll('[data-ms]').forEach(b => b.onclick = () => { const x = L[+b.dataset.ms]; rememberDeleted([x]); [].concat(x.m.ids || x.m.id).forEach(id => markMq(id, 'skipped')); close(); render(); K.toast('Deleted: ' + mqLine(x.p)); if (mqParsed().length) setTimeout(smsReview, 250); });
    });
  }
  document.addEventListener('click', e => { if (e.target.closest('[data-mq="go"]')) smsReview(); });
  let mqSeen = -1;
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && intents().length && window.KibubuGo) { try { KibubuGo.Cloud.soon(300); } catch (e) {} [4000, 12000, 30000].forEach(ms => setTimeout(() => matchIntents(), ms)); } });
  if (window.KibubuGo) KibubuGo.Cloud.on(() => { const n = mq().length; if (n !== mqSeen) { mqSeen = n; if (S().who && S().tab === 'home') render(); try { window.KS && KS.edgeBadge && KS.edgeBadge(); } catch (e) {} } });

  /* ---------- 12. shortcuts and shared SMS ---------- */
  /* 29.4: catch a shared message the moment the page opens, keep it through the PIN screen */
  const SHK = 'kibubu-share-pending';
  function catchShare() {
    try {
      const q = new URLSearchParams(location.search), t = [q.get('title'), q.get('text'), q.get('url')].filter(Boolean).join(' ').trim();
      if (!t) return;
      LS.set(SHK, { text: t, at: Date.now() });
      ['title', 'text', 'url'].forEach(k => q.delete(k));
      history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : ''));
    } catch (e) {}
    shareBanner();
  }
  function shareBanner() {
    const pend = LS.get(SHK, null), lock = $('lock'); let b = $('sharebn');
    if (!pend || !lock) { if (b) b.remove(); return; }
    if (!b) { b = document.createElement('div'); b.id = 'sharebn'; b.style.cssText = 'position:absolute;left:16px;right:16px;top:calc(12px + env(safe-area-inset-top));z-index:5;background:#111;color:#fff;border-radius:16px;padding:12px 14px;font:600 14px/1.35 var(--fb,system-ui);box-shadow:0 10px 30px rgba(0,0,0,.3)'; lock.appendChild(b); }
    b.textContent = '📩 Message received. Enter your PIN to review it.';
  }
  catchShare(); addEventListener('pageshow', catchShare);
  function onUnlock() {
    const q = new URLSearchParams(location.search); let used = false;
    catchShare();
    const pend = LS.get(SHK, null); LS.set(SHK, null); shareBanner();
    const shared = pend && Date.now() - pend.at < 30 * 60000 ? pend.text : '';
    if (shared) { used = true; const go = () => { try { intakeMany(shared); } catch (e) { K.dialog('<h3>Couldn\'t read that message</h3><p>' + esc(String(e && e.message || e)) + '</p><p>Use + › 📩 SMS and paste it instead.</p><div class="btns"><button class="btn ghost" id="sh-ok">OK</button></div>', c => { $('sh-ok').onclick = c; }); } };
      const wait = (n) => { if ($('dlg').hidden || n > 20) go(); else setTimeout(() => wait(n + 1), 400); }; setTimeout(() => wait(0), 300); }
    const add = q.get('add');
    if (add && ['Expenses', 'Income', 'Savings', 'Transfer'].includes(add)) { used = true; K.openNew({ type: add }); }
    if (q.get('sms') !== null) { used = true; K.openNew({}); setTimeout(() => smsDialog(''), 250); }
    if (q.get('shop') !== null) { used = true; setTimeout(() => window.KS && KS.open(null, false, q.get('shop') === '1' ? 'plan' : null), 300); }
    if (q.get('calc') !== null) { used = true; setTimeout(() => window.KC && KC.open(), 300); }
    ['bills', 'goals', 'fuliza'].forEach(k => { if (q.get(k) !== null) { used = true; setTimeout(() => window.KM && KM.open(k), 300); } });
    if (q.get('report') !== null) { used = true; setTimeout(() => window.KM && KM.open('report', q.get('report') || ''), 300); }
    if (q.get('budget') !== null) { used = true; setTimeout(() => K.go('budget'), 300); }
    if (q.get('smsq') !== null) { used = true; setTimeout(smsReview, 400); }
    if (q.get('recon') !== null) { used = true; setTimeout(() => { const p = $('svpanel'); if (p && p.hidden) $('svbub').click(); K.toast('Tap an account to check its balance'); }, 500); }
    if (used) history.replaceState(null, '', location.pathname);
    render();
  }

  /* ---------- 35.9: Pay with M-Pesa ----------
     Kibubu can't move money from a personal M-Pesa (Safaricom offers no way to), so it does everything around it:
     you choose what the payment is for and who it goes to; Kibubu copies the till / paybill / phone number, opens the M-PESA app
     (or the SIM toolkit, or *334#), and remembers the payment as an "intent". When the confirmation SMS arrives (forwarded,
     shared or pasted) with the same amount, it is filed against that intent straight away: no approve step, because you
     started it here. Intents stay on this phone for 2 hours. Saved payees (tills, paybills, Pochi la Biashara, phones) sync. */
  const PI = 'kibubu-payintents', PI_TTL = 24 * 3600e3, PI_WIN = 15 * 60e3;   // 37.2: wait up to a day for a late SMS
  /* 36.2: a waiting payment never expires while the phone is offline. Its 2 hours count from when the internet came back
     (kibubu-onlinesince), so the forwarded SMS still files it automatically after a long offline stretch. */
  const markNet = () => { try { if (!navigator.onLine) LS.set('kibubu-wasoffline', Date.now()); else if (LS.get('kibubu-wasoffline', 0)) { LS.set('kibubu-onlinesince', Date.now()); LS.set('kibubu-wasoffline', 0); } } catch (e) {} };
  addEventListener('online', markNet); addEventListener('offline', markNet); document.addEventListener('visibilitychange', markNet); markNet();
  const alive = x => !navigator.onLine || Date.now() - Math.max(x.at, +LS.get('kibubu-onlinesince', 0) || 0) < PI_TTL;
  const intents = () => (LS.get(PI, []) || []).filter(alive);
  // 36.8: trying the same payment again (same amount, same label) replaces the earlier try instead of waiting twice
  function addIntent(x) { const L = intents().filter(y => !(Math.abs(y.amt - x.amt) < 0.5 && y.label === x.label)); x.id = 'pi' + Date.now().toString(36); x.at = Date.now(); L.push(x); LS.set(PI, L); return x; }
  function dropIntent(id) { LS.set(PI, intents().filter(x => x.id !== id)); }
  function intentFor(p) {
    if (!p || p.kind === 'Income' || p.how === 'From bank') return null;
    // 36.8: only M-PESA's own "sent / paid" messages from your M-Pesa can confirm a payment you started in Kibubu.
    // Bank SMS (Co-op "MPESA transfer of KES 100 to …") never match: that money left the bank, not your M-Pesa.
    if (p.src === 'bank' || /bank/i.test(p.how || '')) return null;
    const move = p.how === 'Withdrawn' || /shwari/i.test(p.party || ''), ts = p.ts || Date.now();   // 36.3: moves to M-Shwari / cash only match an entry you started
    // 36.8: the M-PESA time on the SMS must fall within 15 minutes after you tapped Pay. A payment you cancelled at the PIN
    // never gets an SMS, so it can no longer catch an unrelated one later (it still counts the M-PESA time, so offline is fine).
    return intents().find(x => Math.abs(x.amt - p.amt) < 0.5 && ts >= x.at - 10 * 60e3 && ts <= x.at + PI_WIN && (!move || x.kind === 'tx')) || null;
  }
  const payKey = () => 'payees:' + S().who;
  const payees = () => { const v = ((S().set || {})[payKey()] || {}).v; return Array.isArray(v) ? v : []; };
  const PTYPE = { till: 'Till', paybill: 'Paybill', pochi: 'Pochi la Biashara', phone: 'Send money' };
  const catFor = kind => { const C = catsOf('Expenses'); const re = { fare: /transport to work/i, fare2: /transport/i, soko: /soko/i, shop: /supermarket/i }; return kind === 'fare' ? (C.find(c => re.fare.test(c)) || C.find(c => re.fare2.test(c)) || '') : kind === 'soko' ? (C.find(c => re.soko.test(c)) || '') : kind === 'shop' ? (C.find(c => re.shop.test(c)) || '') : ''; };
  const filing = new Set();
  async function fileIntent(x, p, mqIds) {
    const key = (p.code || '') + x.id; if (filing.has(key)) return; filing.add(key); dropIntent(x.id);
    const acct = mpesaAcct(), codeN = p.code ? ' · M-Pesa ' + p.code : '', party = p.party ? ' · ' + p.party : '';
    try {
      if (x.kind === 'shop' && window.KS && KS.payFromIntent) await KS.payFromIntent(x, p.d, acct, codeN);
      else if (x.kind === 'tx' && x.draft) await K.addEntry(Object.assign({}, x.draft, { amt: String(p.amt), d: p.d, note: (x.draft.note ? x.draft.note + ' · ' : '') + (p.party || 'M-Pesa') + codeN }));   // 36.3
      else await K.addEntry({ type: 'Expenses', cat: x.cat, amt: String(p.amt), d: p.d, acct, note: (x.note || x.label) + (x.payee ? '' : party) + codeN });
      if (p.fee > 0) await K.addEntry({ type: 'Expenses', cat: feeCat(), amt: String(p.fee), d: p.d, acct: (x.draft && x.draft.acct) || acct, note: 'Transaction cost · ' + x.label + codeN });
      [].concat(mqIds || []).forEach(id => markMq(id, 'approved'));
      if (p.party && x.kind !== 'shop' && x.cat) { const L = LS.get('kibubu-smscat', {}); L[p.party.toUpperCase()] = { type: 'Expenses', cat: x.cat, acct }; LS.set('kibubu-smscat', L); }
      try { K.sfx && K.sfx('expense'); } catch (e) {}
      K.toast('Filed: ' + x.label + ' · KES ' + fmt(p.amt) + (p.fee > 0 ? ' + KES ' + fmt(p.fee) + ' cost' : '') + ' ✓');
      render();
    } catch (e) { filing.delete(key); }
  }
  async function matchIntents() {
    if (!intents().length) return 0; let n = 0;
    for (const m of mq()) { const p = parseAny(m.text); const x = p && !(p.code && tx().some(t => (t.note || '').includes(p.code))) ? intentFor(p) : null; if (x) { await fileIntent(x, p, m.id); n++; } }
    return n;
  }
  /* 36.0: dual-SIM phones have one SIM toolkit per SIM. The Safaricom SIM is chosen once and remembered (kibubu-stksim):
     SIM 1 = com.android.stk; SIM 2 = com.android.stk2 (most phones) or the SIM-2 screen of com.android.stk (MediaTek phones) */
  /* 36.1: Chrome only opens apps that accept browser links, and the SIM toolkit and M-PESA app don't. So the Kibubu app
     (APK 36.1+) has a small helper screen, kibubu-stk://open, that opens the SIM toolkit labelled "Safaricom" (or the M-PESA
     app with ?app=…) for us. Without the new APK, a fallback address brings you back here with a clear message. */
  const HELPER = 'io.github.hkaguri.twa';
  function stkFailed() {
    K.dialog('<h3>Update the Kibubu app</h3><p>Paying with *334# needs the latest Kibubu app (Kibubu-37.7.apk). Install it over the current one, then try again. Your data stays.</p><p>For now, dial *334# or open M-PESA yourself. The number is already copied, and Kibubu still files the payment when the SMS arrives.</p><div class="btns"><button class="btn red" id="sk-ussd">Dial *334#</button><button class="btn ghost" id="sk-x">Close</button></div>', c => {
      $('sk-x').onclick = c; $('sk-ussd').onclick = () => { c(); openMpesa('ussd'); };
    });
  }
  const failCheck = () => { if (/^#stkfail/.test(location.hash)) { history.replaceState(history.state, '', location.href.split('#')[0]); stkFailed(); } };
  addEventListener('hashchange', failCheck); setTimeout(failCheck, 1500);
  /* 36.4: the menu steps for Kibubu Pay helper (from your Safaricom SIM toolkit). t: tap, t?: tap if shown, i:<word>:<value> type */
  function stkSteps(y, amt) {
    const A = String(Math.round(+amt || 0)), M = 't:M-PESA', L = 't:Lipa na M-PESA';
    if (!y) return M;
    const no = String(y.no).replace(/\s/g, '');
    return y.type === 'till' ? [M, L, 't:Buy Goods and Services', 't?:Enter till no', 'i:till:' + no, 'i:amount:' + A].join('|')
      : y.type === 'paybill' ? [M, L, 't:Pay Bill', 't?:Enter business no.', 'i:business:' + no].concat(y.acc ? ['i:account:' + String(y.acc).replace(/\s/g, '')] : []).concat(['i:amount:' + A]).join('|')
      : y.type === 'pochi' ? [M, L, 't:Pochi La Biashara', 't?:Enter phone no.', 'i:phone:' + no, 'i:amount:' + A].join('|')
      : [M, 't:Send Money', 't?:Enter phone no.', 'i:phone:' + no, 'i:amount:' + A].join('|');
  }
  const helperOn = () => !!LS.get('kibubu-helperon', false);
  function helperSetup() {
    K.dialog('<h3>Skip the menus</h3><p><b>Kibubu Pay helper</b> goes through the M-PESA *334# menus for you: Lipa na M-PESA › Pay Bill, then types the number, account and amount. <b>It stops at the PIN screen.</b> You check the details and enter your PIN yourself. It never reads or types your PIN.</p>'
      + '<ol class="pysteps"><li>Tap <b>Open Accessibility settings</b>.</li><li>Find <b>Kibubu Pay helper</b> (sometimes under <i>Downloaded apps</i> or <i>Installed apps</i>) and switch it on.</li><li>If Android says it is a <i>restricted setting</i>: open Settings › Apps › Kibubu › ⋮ (top right) › <b>Allow restricted settings</b>, then try again.</li><li>Come back and tap <b>It’s on</b>.</li></ol>'
      + '<div class="btns"><button class="btn red" id="hp-open">Open Accessibility settings</button><button class="btn ghost" id="hp-on">It’s on</button><button class="btn ghost" id="hp-off">' + (helperOn() ? 'Turn off (use the menus myself)' : 'Not now') + '</button></div>', c => {
      $('hp-open').onclick = () => openMpesa('settings');
      $('hp-on').onclick = () => { c(); LS.set('kibubu-helperon', true); K.toast('Menu helper on. Pay with M-Pesa now goes straight to the right screen.'); };
      $('hp-off').onclick = () => { c(); if (helperOn()) { LS.set('kibubu-helperon', false); K.toast('Menu helper off for Kibubu. You can also switch it off in Accessibility.'); } };
    });
  }
  function openMpesa(how, steps) {
    const back = encodeURIComponent(location.href.split('#')[0] + '#stkfail=1');
    const url = how === 'ussd' ? 'tel:*334%23'
      : 'intent://open' + (how === 'app' ? '?app=com.safaricom.mpesa.lifestyle' : how === 'settings' ? '?settings=1' : steps && how === 'stk' ? '?steps=' + encodeURIComponent(steps) : '') + '#Intent;scheme=kibubu-stk;package=' + HELPER + ';S.browser_fallback_url=' + back + ';end';
    LS.set('kibubu-payhow', how);
    if (window.__kbNoNav) { window.__kbOpened = url; return; }   // tests
    if (document.documentElement.classList.contains('desk') && !/Android|iPhone|iPad/i.test(navigator.userAgent)) { K.toast('Pay on your phone now. Kibubu files it when the M-Pesa SMS arrives.'); return; }   // 37.3: a computer cannot dial
    setTimeout(() => { location.href = url; }, 120);
  }
  /* the sheet: what for, who to, how much, then open M-Pesa */
  function payNow(pre) {
    pre = pre || {};
    if (K.mpOn && !K.mpOn()) return K.toast('Pay with M-Pesa is off for you. Turn it on in Settings › Notifications.');
    const fixedKind = pre.kind === 'shop' || pre.kind === 'tx';
    const P = payees(), how = LS.get('kibubu-payhow', 'app'), fixed = !!pre.fixedAmt, C = catsOf('Expenses');
    let purpose = pre.kind || 'fare';
    const purposes = [['fare', '🚌', 'Fare'], ['soko', '🥬', 'Soko'], ['shop', '🛒', 'Shop / till'], ['other', '•••', 'Other']];
    const body = () => '<h3>' + esc(pre.title || 'Pay with M-Pesa') + '</h3>'
      + (fixedKind ? '' : '<div class="pyp">' + purposes.map(([k, ic, l]) => '<button data-pp="' + k + '" aria-pressed="' + (purpose === k) + '"><span>' + ic + '</span>' + l + '</button>').join('') + '</div>'
        + '<label class="pyl" id="py-catw"' + (purpose === 'other' ? '' : ' hidden') + '>Category<select id="py-cat" class="dlg-in">' + C.map(c => '<option>' + esc(c) + '</option>').join('') + '</select></label>')
      + '<label class="pyl">Amount (KES)<input id="py-a" class="dlg-in" inputmode="decimal" value="' + (pre.amt ? Math.round(pre.amt * 100) / 100 : '') + '"' + (fixed ? ' readonly' : '') + ' placeholder="e.g. 100"></label>'
      + (fixedKind ? '' : '<label class="pyl">Paid from<select id="py-ac" class="dlg-in">' + K.ACCTS().map(a => '<option' + (a === mpesaAcct() ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></label>')
      + '<label class="pyl" id="py-tow">Pay to<select id="py-to" class="dlg-in"><option value="">Choose when paying (no number to copy)</option>' + P.map((y, i) => '<option value="' + i + '">' + esc(y.name) + ' · ' + PTYPE[y.type] + ' ' + esc(y.no) + (y.acc ? ' acc ' + esc(y.acc) : '') + '</option>').join('') + '<option value="new">+ New payee…</option></select></label>'
      + '<div id="py-new" hidden class="pynew"><input id="py-nn" class="dlg-in" placeholder="Name, e.g. Mama Njeri (soko)"><div class="pyrow"><select id="py-nt" class="dlg-in"><option value="till">Till</option><option value="paybill">Paybill</option><option value="pochi">Pochi la Biashara</option><option value="phone">Send money (phone)</option></select><input id="py-no" class="dlg-in" inputmode="numeric" placeholder="Number"></div><input id="py-acc" class="dlg-in" placeholder="Account number (paybill only)" hidden><label class="chk"><input type="checkbox" id="py-sv" checked> Save this payee</label></div>'
      + '<div class="pylog" id="py-lg" hidden><p class="pyhint">The M-Pesa steps are only for your own M-Pesa. From this account it is simply logged.</p><button class="btn red" id="py-lgb">Log it</button></div>'
      + '<div class="pyhow" id="py-how"><button class="btn red" data-go="stk">Pay with *334#</button><button class="rplink pyhelp" id="py-help">' + (helperOn() ? '⚡ Menu helper is on' : '⚡ Skip the menus: set up the menu helper') + '</button><button class="btn ghost" data-go="app">M-PESA app</button><button class="btn ghost" data-go="ussd">Dial *334# myself</button></div>'
      + '<p class="pyhint">Kibubu copies the number, opens M-Pesa and waits for the confirmation SMS. When it arrives, the payment' + (pre.kind === 'shop' ? ' and its items are' : ' is') + ' filed for you, with the transaction cost. <button class="rplink" id="py-x">Cancel</button></p>';
    K.dialog(body(), close => {
      const bind = () => {
        $('py-x').onclick = close;
        document.querySelectorAll('[data-pp]').forEach(b => b.onclick = () => { purpose = b.dataset.pp; document.querySelectorAll('[data-pp]').forEach(z => z.setAttribute('aria-pressed', z === b)); $('py-catw').hidden = purpose !== 'other';
          const y = P[+$('py-to').value]; if (!(y && y.cat)) { /* nothing */ } });
        $('py-to').onchange = () => { $('py-new').hidden = $('py-to').value !== 'new'; const y = P[+$('py-to').value]; if (y && y.kind && pre.kind !== 'shop') { purpose = y.kind; document.querySelectorAll('[data-pp]').forEach(z => z.setAttribute('aria-pressed', z.dataset.pp === purpose)); $('py-catw').hidden = purpose !== 'other'; if (y.kind === 'other' && y.cat) $('py-cat').value = y.cat; } };
        // 36.1: the M-Pesa steps only for your own M-Pesa (M-Pesa Henry on Henry's phone, M-Pesa Essie on Essie's)
        const own = () => !$('py-ac') || $('py-ac').value === mpesaAcct();
        const togg = () => { const o = own(); $('py-how').hidden = !o; $('py-tow').hidden = !o; $('py-new').hidden = !o || $('py-to').value !== 'new'; $('py-lg').hidden = o; document.querySelectorAll('.pyhint:not(#py-lg .pyhint)').forEach(x => x.hidden = !o); };
        if ($('py-ac')) { $('py-ac').onchange = togg; togg(); }
        if ($('py-lgb')) $('py-lgb').onclick = async () => {
          const amt = +String($('py-a').value).replace(/,/g, ''); if (!(amt > 0)) { $('py-a').focus(); return K.toast('Type the amount first'); }
          const cat = purpose === 'other' ? $('py-cat').value : catFor(purpose); if (!cat) return K.toast('Pick a category under Other');
          const acct = $('py-ac').value; close();
          await K.addEntry({ type: 'Expenses', cat, amt: String(amt), d: today(), acct, note: purpose === 'fare' ? 'Fare' : purpose === 'soko' ? 'Soko' : purpose === 'shop' ? 'Shop' : cat });
          K.toast('Logged ' + cat + ' · KES ' + fmt(amt) + ' from ' + acct); render();
        };
        if ($('py-help')) $('py-help').onclick = () => { close(); helperSetup(); };
        if ($('py-nt')) $('py-nt').onchange = () => { $('py-acc').hidden = $('py-nt').value !== 'paybill'; };
        $('dlgbox').querySelectorAll('[data-go]').forEach(b => b.onclick = async () => {   // 37.3: only the Pay window's own buttons (was also taking over the tab bar)
          const amt = +String($('py-a').value).replace(/,/g, ''); if (!(amt > 0)) { $('py-a').focus(); return K.toast('Type the amount first'); }
          let y = null;
          if ($('py-to').value === 'new') {
            const no = $('py-no').value.replace(/\s/g, ''); if (!no) { $('py-no').focus(); return K.toast('Type the till, paybill or phone number'); }
            y = { name: $('py-nn').value.trim() || PTYPE[$('py-nt').value] + ' ' + no, type: $('py-nt').value, no, acc: $('py-acc').value.trim(), kind: fixedKind ? 'other' : purpose };
            if (purpose === 'other' && $('py-cat')) y.cat = $('py-cat').value;
            if ($('py-sv').checked) K.setSetting(payKey(), payees().concat([y]));
          } else if ($('py-to').value !== '') y = P[+$('py-to').value];
          const cat = fixedKind ? '' : purpose === 'other' ? $('py-cat').value : catFor(purpose);
          if (!fixedKind && !cat) return K.toast('Pick a category under Other');
          const label = pre.label || (purpose === 'fare' ? 'Fare' : purpose === 'soko' ? 'Soko' : purpose === 'shop' ? 'Shop' : cat) + (y ? ' · ' + y.name : '');
          addIntent(Object.assign({ amt, cat, label, note: label, payee: !!y, kind: fixedKind ? pre.kind : purpose }, pre.payload || {}));
          const copy = y ? y.no : String(amt);
          try { await navigator.clipboard.writeText(copy); } catch (e) {}
          close();
          // 36.0: a cheat card with the exact menu path and what to paste or type, then M-Pesa opens
          const path = !y ? '*334# › pick the right menu' : y.type === 'till' ? '*334# › Lipa na M-PESA › Buy Goods and Services' : y.type === 'paybill' ? '*334# › Lipa na M-PESA › Pay Bill' : y.type === 'pochi' ? '*334# › Lipa na M-PESA › Pochi La Biashara' : '*334# › Send Money';
          const auto = b.dataset.go === 'stk' && !!y;   // 36.6: steps always go along; without the helper they are simply ignored
          const offNote = navigator.onLine ? '' : '<p class="pyauto">📶 You are offline. *334# still works without data. Kibubu files this payment when the M-PESA SMS reaches it after you are back online.</p>';
          K.dialog('<h3>Pay KES ' + fmt(amt) + '</h3>' + offNote + (auto ? '<p class="pyauto">⚡ Kibubu dials *334#, picks the menus and types these for you. Check them, then enter your PIN. If M-PESA says “Connection problem”, leave it: Kibubu dials again by itself.</p>' : '') + '<div class="pycard"><p class="pypath">' + esc(path) + '</p>'
            + (y ? '<div class="pystep"><span>' + (y.type === 'till' ? 'Till number' : y.type === 'paybill' ? 'Business number' : 'Phone number') + '</span><b>' + esc(y.no) + '</b><em>copied · long-press › Paste</em></div>' : '')
            + (y && y.acc ? '<div class="pystep"><span>Account number</span><b>' + esc(y.acc) + '</b></div>' : '')
            + '<div class="pystep"><span>Amount</span><b>' + fmt(amt) + '</b></div><div class="pystep"><span>PIN</span><b>your M-PESA PIN</b></div></div>'
            + '<p class="pyhint">Come back to Kibubu when the SMS arrives. It files the payment' + (pre.kind === 'shop' ? ' and the items' : '') + ' by itself.</p><div class="btns"><button class="btn red" id="pc-go">' + (b.dataset.go === 'stk' ? 'Pay with *334#' : b.dataset.go === 'app' ? 'Open M-PESA app' : 'Dial *334#') + '</button></div>', c2 => {
            $('pc-go').onclick = () => { c2(); openMpesa(b.dataset.go, stkSteps(y, amt)); };
          });
        });
      };
      bind();
    });
  }
  /* waiting payments: shown in M-Pesa on hold, with "log without the SMS" and "cancel" */
  function intentsHtml() {
    const L = intents(); if (!L.length) return '';
    return '<div class="pyw"><b>Waiting for the M-Pesa SMS</b>' + L.map(x => '<div class="pywr"><span>' + esc(x.label) + ' · KES ' + fmt(x.amt) + '<small> · ' + new Date(x.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '</small></span><button class="rplink" data-pil="' + x.id + '">Log now</button><button class="rplink" data-pic="' + x.id + '">Cancel</button></div>').join('') + '</div>';
  }
  function bindIntents(close) {
    document.querySelectorAll('[data-pic]').forEach(b => b.onclick = () => { dropIntent(b.dataset.pic); close(); K.toast('Cancelled. Nothing was logged.'); smsReview(); });
    document.querySelectorAll('[data-pil]').forEach(b => b.onclick = async () => { const x = intents().find(y => y.id === b.dataset.pil); if (!x) return; close(); await fileIntent(x, { amt: x.amt, d: today(), fee: 0, party: '', code: '' }, null); });
  }
  /* =====================================================================================
     37.1: Developer › Health & tests (Henry only). Read-only by design: it never saves an entry or a setting and never
     writes to the sheet. Performance and strain run on a throwaway copy held in memory ("sandbox"); while it runs,
     settings writes, budget alerts and goal snapshots are switched off, and the real entries come back at the end.
     ===================================================================================== */
  const DT = { last: '' };
  const ms = t => Math.round(performance.now() - t);
  const tick = () => new Promise(r => setTimeout(r, 0));
  async function timeTabs() {
    const out = {}, was = S().tab;
    for (const tab of ['home', 'budget', 'savings', 'history']) {
      const t = performance.now(); K.go(tab); K.render(); await tick(); out[tab] = ms(t);
    }
    K.go(was); K.render(); return out;
  }
  function synth(mult, real) {   // copies of the real entries, each copy moved back 30 days, ids made unique
    const base = (real || []).filter(t => t.d && t.type), out = base.slice();
    const shift = (d, k) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() - 30 * k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    for (let k = 1; k < mult; k++) base.forEach(t => out.push(Object.assign({}, t, { id: String(t.id).replace(/(L?)$/, 'x' + k + '$1'), d: shift(t.d, k) })));
    return out;
  }
  function sampleSms(n) {
    const L = [], pad = (v, k) => String(v).padStart(k, '0'), d = new Date(), dd = pad(d.getDate(), 2) + '/' + pad(d.getMonth() + 1, 2) + '/' + String(d.getFullYear()).slice(2);
    const dash = pad(d.getDate(), 2) + '-' + pad(d.getMonth() + 1, 2) + '-' + d.getFullYear();
    for (let i = 0; i < n; i++) {
      const code = 'ZZ' + pad(i, 4) + 'TEST'.slice(0, 4), h = 8 + i % 10, tm = (h > 12 ? h - 12 : h) + ':' + pad(i % 60, 2) + ' ' + (h >= 12 ? 'PM' : 'AM'), amt = [20, 50, 100, 150, 200][i % 5];
      const k = i % 6;
      L.push(k === 0 ? code + ' Confirmed. Ksh' + amt + '.00 paid to NAIVAS. on ' + dd + ' at ' + tm + '.New M-PESA balance is Ksh900.00. Transaction cost, Ksh0.00.'
        : k === 1 ? code + ' Confirmed. Ksh' + amt + '.00 sent to KPLC PREPAID for account 54601718775 on ' + dd + ' at ' + tm + ' New M-PESA balance is Ksh227.88. Transaction cost, Ksh5.00.'
        : k === 2 ? code + ' Confirmed.You have received Ksh' + amt + '.00 from CO-OP BANK 149444 on ' + dd + ' at ' + tm + ' New M-PESA balance is Ksh447.88.'
        : k === 3 ? 'Please NEVER share your PIN. Ref:AC70' + pad(i, 6) + ': Dear HENRY, MPESA transfer of KES ' + amt + ' to ESTHER NDUUME MUMO-254798041971 at ' + dash + ' ' + pad(h > 12 ? h - 12 : h, 2) + ':' + pad(i % 60, 2) + ' ' + (h >= 12 ? 'PM' : 'AM') + ' was successful.MPESA Ref:' + code + '.'
        : k === 4 ? 'Please NEVER share your PIN. Ref:AC71' + pad(i, 6) + ': Dear HENRY, MPESA transfer of KES ' + amt + ' to HENRY KAGURI-254711222333 at ' + dash + ' ' + pad(h > 12 ? h - 12 : h, 2) + ':' + pad(i % 60, 2) + ' ' + (h >= 12 ? 'PM' : 'AM') + ' was successful.MPESA Ref:' + code + '.'
        : 'Your Bonga points balance is 1,234. Dial *126# to redeem.');
    }
    return L;
  }
  async function runDevTests(onLine) {
    const R = [], add = (sec, ok, name, detail) => { R.push({ sec, ok, name, detail: detail || '' }); onLine && onLine(R); };
    const C = window.KibubuGo && KibubuGo.Cloud;
    // 1) health
    try {
      const st = C ? C.state() : {}, ago = st.last ? Math.round((Date.now() - st.last) / 60000) : null;
      add('Health', !st.err, 'This phone: Kibubu ' + K.VER, (ago === null ? 'never synced' : 'last sync ' + ago + ' min ago') + (st.pending ? ' · ' + st.pending + ' waiting to send' : '') + (st.err ? ' · ' + st.err : ''));
      const t = performance.now(); const h = C ? await C.op('health') : { ok: false };
      if (h && h.ok) {
        const rt = ms(t);
        add('Health', rt < 4000, 'Server round trip', rt + ' ms');
        add('Health', !!h.hourly && Date.now() - (h.lastHourly || 0) < 3 * 3600e3, 'Hourly job', h.lastHourly ? 'last run ' + Math.round((Date.now() - h.lastHourly) / 60000) + ' min ago' : 'never ran');
        add('Health', (h.smsNew || 0) < 50, 'M-Pesa on hold (server)', (h.smsNew || 0) + ' waiting');
        add('Health', h.pushPhones >= 1, 'Phones receiving notifications', String(h.pushPhones || 0));
        add('Health', null, 'Family sheet', (h.entries || 0).toLocaleString('en-KE') + ' entries · server version ' + h.server);
      } else add('Health', false, 'Server check', h && h.error ? h.error : 'offline or not deployed');
      let bytes = 0; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); bytes += k.length + (localStorage.getItem(k) || '').length; }
      add('Health', bytes < 4e6, 'Storage on this phone', Math.round(bytes / 1024) + ' KB of about 5,000 KB');
    } catch (e) { add('Health', false, 'Health check', String(e && e.message || e)); }
    // 2) data check (reads the real entries)
    try {
      const all = tx(), byId = new Map(all.map(t => [t.id, t]));
      const legs = all.filter(t => K.isLinked(t)), orphans = legs.filter(l => !byId.get(l.id.slice(0, -1)));
      add('Data', !orphans.length, 'Every account line has its entry', orphans.length ? orphans.length + ' orphan line(s): ' + orphans.slice(0, 3).map(o => o.cat + ' ' + o.amt + ' ' + o.d).join(', ') : legs.length + ' lines checked');
      const bad = legs.filter(l => { const m = byId.get(l.id.slice(0, -1)); return m && (Math.abs(Math.abs(+m.amt) - Math.abs(+l.amt)) > 0.01 || m.d !== l.d); });
      add('Data', !bad.length, 'Entry and account line agree (amount, date)', bad.length ? bad.length + ' mismatch(es)' : 'all agree');
      const codes = {}; all.filter(t => !K.isLinked(t) && !/transaction (cost|charges)/i.test((t.note || '') + ' ' + t.cat)).forEach(t => (String(t.note || '').match(/\b[A-Z0-9]{10}\b/g) || []).filter(c => /\d/.test(c) && /[A-Z]/.test(c)).forEach(c => (codes[c] = codes[c] || []).push(t)));
      const dups = Object.entries(codes).filter(([, v]) => v.length > 1);
      add('Data', !dups.length, 'No M-Pesa code logged twice', dups.length ? dups.slice(0, 3).map(([c, v]) => c + ' ×' + v.length).join(', ') : 'none');
      const blank = all.filter(t => !t.d || !t.type || !t.cat).length; add('Data', !blank, 'No blank entries', blank ? blank + ' blank' : 'none');
      const neg = Object.entries(balances()).filter(([, a]) => a < -1); add('Data', !neg.length, 'No account below zero', neg.length ? neg.map(([c, a]) => c + ' ' + money(a)).join(', ') : 'all accounts at or above zero');
      const old = all.filter(t => t.pending && Date.now() - (t.at || 0) > 864e5).length; add('Data', !old, 'Nothing stuck on this phone for over a day', old ? old + ' entries' : 'none');
    } catch (e) { add('Data', false, 'Data check', String(e && e.message || e)); }
    // 3) performance + 4) strain on a copy (sandbox)
    const real = S().txs, realTab = S().tab;
    window.__kbSandbox = true;
    try {
      const n0 = tx().length;
      const r1 = await timeTabs(); add('Performance', Math.max(...Object.values(r1)) < 300, 'Tabs with today\'s data (' + n0.toLocaleString('en-KE') + ' entries)', Object.entries(r1).map(([k, v]) => k + ' ' + v + ' ms').join(' · '));
      for (const mult of [10, 50]) {
        K.S.txs = synth(mult, real); const n = K.allTx().length;
        const r = await timeTabs(); const worst = Math.max(...Object.values(r));
        add('Performance', worst < 600, 'Tabs with a ' + mult + '× copy (' + n.toLocaleString('en-KE') + ' entries)', Object.entries(r).map(([k, v]) => k + ' ' + v + ' ms').join(' · '));
        let t = performance.now(); const all = K.allTx(); all.forEach(x => K.isLinked(x) && K.mainOf(x)); add('Performance', ms(t) < 200, 'Look up every account line (' + mult + '×)', ms(t) + ' ms');
      }
      K.S.txs = real;
      // strain: 300 SMS parsed and grouped
      const L = sampleSms(300).concat(sampleSms(20));   // last 20 repeat earlier ones
      let t = performance.now(); const P = L.map(x => { try { return parseAny(x); } catch (e) { return null; } }); const pt = ms(t);
      const ok = P.filter(Boolean), noise = P.length - ok.length;
      add('Strain', pt < 800, '320 SMS read', pt + ' ms · ' + ok.length + ' understood · ' + noise + ' ignored (not transactions)');
      t = performance.now(); const G = groupHour(ok.map((p, i) => ({ m: { id: 'z' + i, at: 0 }, p }))); add('Strain', ms(t) < 500, 'Grouped into on-hold items', ms(t) + ' ms · ' + G.length + ' items');
      const gE = G.filter(g => /ESTHER/.test(g.p.party || '')), gH = G.filter(g => /HENRY KAGURI/.test(g.p.party || ''));
      add('Strain', gE.every(g => !/HENRY/.test(g.p.party)) && gH.every(g => !/ESTHER/.test(g.p.party)), 'Co-op transfers to Esther and to Henry never share a group', gE.length + ' Esther group(s), ' + gH.length + ' Henry group(s)');
      const kp = ok.find(p => /KPLC/.test(p.party || '')); add('Strain', !!kp && +kp.fee === 5, 'KPLC transaction cost read', kp ? 'fee KES ' + kp.fee : 'not found');
      add('Strain', ok.filter(p => p.src === 'bank').every(p => !intentFor(p)), 'Bank SMS never confirm a Pay with M-Pesa payment', 'checked ' + ok.filter(p => p.src === 'bank').length);
    } catch (e) { add('Performance', false, 'Sandbox run', String(e && e.message || e)); }
    finally { K.S.txs = real; window.__kbSandbox = false; K.go(realTab); K.render(); }
    // 5) logic checks (scenario rules, no writes)
    try {
      const st = (y, a) => stkSteps(y, a);
      add('Logic', /Buy Goods and Services.*i:till:540004\|i:amount:100$/.test(st({ type: 'till', no: '540004' }, 100)), 'Till steps for the *334# helper', st({ type: 'till', no: '540004' }, 100));
      add('Logic', /Pay Bill.*i:business:247247\|i:account:12345\|i:amount:50$/.test(st({ type: 'paybill', no: '247247', acc: '12345' }, 50)), 'Paybill steps with an account');
      add('Logic', /Send Money.*i:phone:0712345678/.test(st({ type: 'phone', no: '0712345678' }, 20)), 'Send money steps');
      const rb = window.KM && KM.parseRentBill ? KM.parseRentBill('Dear tenant, kindly pay your rent of KSH 14,100 for January due on 5th. Penalty applies.') : null;
      add('Logic', !!rb, 'Rent bill SMS understood', rb ? JSON.stringify(rb).slice(0, 80) : 'not understood');
      const sp = window.KM && KM.splitFor ? KM.splitFor('Rent', 14100) : null; add('Logic', !!sp && Math.round(sp.rent) === 13000, 'Rent 14,100 splits into rent 13,000 + water', sp ? 'rent ' + sp.rent + ' · water ' + sp.water : '—');
      const ym = S().month, withC = tx().filter(t => t.type === 'Savings' && t.d && t.d.startsWith(ym) && /^(recon\b|balance correction\b)/i.test(String(t.note || '').trim())).length;
      add('Logic', true, 'Balance corrections left out of this month\'s savings', withC ? withC + ' correction(s) this month kept in balances only' : 'none this month');
      add('Logic', !!K.fromSms && K.fromSms({ type: 'Expenses', smsParty: 'X' }) === true && K.fromSms({ type: 'Expenses', note: 'lunch' }) === false, 'Approving an SMS never offers Pay with M-Pesa');
    } catch (e) { add('Logic', false, 'Logic checks', String(e && e.message || e)); }
    const pass = R.filter(r => r.ok === true).length, fail = R.filter(r => r.ok === false).length;
    DT.last = 'Kibubu ' + K.VER + ' · Health & tests · ' + new Date().toLocaleString('en-GB') + '\n' + pass + ' passed, ' + fail + ' to look at\n\n' + R.map(r => (r.ok === true ? '✅' : r.ok === false ? '⚠️' : '•') + ' ' + r.sec + ' · ' + r.name + (r.detail ? ' — ' + r.detail : '')).join('\n');
    return { R, pass, fail };
  }
  async function devTestsUi() {
    const box = $('dt-out'), go = $('dt-run'), sh = $('dt-share'); if (!box || !S().owner) return;
    go.disabled = true; sh.hidden = true; box.innerHTML = '<p class="muted">Running… this takes about a minute. Kibubu may flicker while it tests a copy of your data.</p>';
    const draw = R => { box.innerHTML = R.map(r => '<div class="hrow"><i>' + (r.ok === true ? '✅' : r.ok === false ? '⚠️' : '•') + '</i><span><b>' + esc(r.sec + ' · ' + r.name) + '</b>' + (r.detail ? '<small>' + esc(r.detail) + '</small>' : '') + '</span></div>').join(''); };
    try { const res = await runDevTests(draw); draw(res.R); box.insertAdjacentHTML('afterbegin', '<p><b>' + res.pass + ' passed, ' + res.fail + ' to look at.</b> Nothing was saved or changed.</p>'); sh.hidden = false; }
    catch (e) { box.innerHTML = '<p>Tests stopped: ' + esc(String(e && e.message || e)) + '</p>'; }
    go.disabled = false;
  }
  document.addEventListener('click', async e => {
    if (e.target.closest('#dt-run')) devTestsUi();
    if (e.target.closest('#dt-share')) {
      const text = DT.last; if (!text) return;
      try { if (navigator.share) { await navigator.share({ title: 'Kibubu health & tests', text }); return; } } catch (x) { if (x && x.name === 'AbortError') return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'text/plain' })); a.download = 'Kibubu tests ' + new Date().toISOString().slice(0, 10) + '.txt'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
    }
  });
  window.KF = { applySms, guessCat, mpesaAcct, runDevTests, helperSetup, stkSteps, payNow, matchIntents, intents, intentFor, feeCat, mqNotif, parseAny, parseBank, groupHour, importDialog, intake, intakeMany, splitMpesa, mqIds: () => { try { return mqParsed().flatMap(x => [].concat(x.m.ids || x.m.id)); } catch (e) { return []; } }, mqCount: () => { try { return mqParsed().length; } catch (e) { return 0; } }, histPeriod: () => { const ym = S().month, d = new Date(+ym.slice(0, 4), +ym.slice(5, 7) - 1, 1); return HF.per === 'month' ? d.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : HF.per === 'year' ? 'All of ' + ym.slice(0, 4) : HF.per === 'all' ? 'All time' : (HF.from || '…') + ' to ' + (HF.to || '…'); }, smsReview, sheetOpened() { sheetFor = null; drawSheetExtras(); }, render, histMatch, afterSave, onUnlock, parseMpesa, reconcile, reportText, _test: { occurrences, dueRecurring, chState, goalState, HF } };
  if (S().who) render();
})();
