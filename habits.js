/* Kibubu 37.8: good money habits, built in.
   - KH.ownTarget(draft): money going to your own account (Essie, M-Shwari, Co-op, Cytonn, cash) is a transfer, not spending
   - KH.catFor(payee, type): your category rules, then what that payee was logged as before
   - Home card: cash you hold that has not been accounted for
   - KH.statement(): the monthly M-Pesa statement check (PDF or text), for your own M-Pesa only */
(() => {
  const K = () => window.K, $ = id => document.getElementById(id);
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => (+n || 0).toLocaleString('en-KE', { maximumFractionDigits: 2 });
  const money = n => 'KES ' + fmt(n);
  const me = () => (K() && K().S.who) || '';
  const nameOf = w => ((K() && K().PEOPLE[w]) || {}).name || '';
  const other = () => me() === 'henry' ? 'essie' : 'henry';
  const accts = () => (K() && K().ACCTS()) || [];
  const acctOf = n => accts().find(a => a === n) || '';
  const ownMpesa = () => acctOf('M-Pesa ' + nameOf(me()));
  const ownCash = () => acctOf('Cash ' + nameOf(me()));
  const LSg = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const LSs = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const today = () => K().todayStr();

  /* ---------- 1. own money is a transfer ---------- */
  function ownTarget(D) {
    const segs = String(D.note || '').split('·').map(x => x.trim().toLowerCase()).filter(Boolean), all = segs.join(' ') + ' ' + String(D.cat || '').toLowerCase();
    const who = me(), n = nameOf(who);
    const partner = who === 'henry' ? /^(sent to |send to |to )?(essie|esther( nduume)?( mumo)?|esther mumo)$/ : /^(sent to |send to |to )?(henry|henry kaguri|henry shindano( kaguri)?)$/;
    if (segs.some(x => partner.test(x))) return acctOf('M-Pesa ' + nameOf(other()));
    if (/\bm-?shwari\b/.test(all) && !/loan/.test(all)) return acctOf('M-Shwari ' + n);
    if (/\bcytonn\b/.test(all)) return acctOf('Cytonn MMF');
    if (/\b(co-?op(erative)?( bank)?|yea account|to yea)\b/.test(all) && who === 'henry' && !/\bloan\b/.test(all)) return acctOf('Yea Transaction Account');
    if (/\b(cash withdrawal|withdrawal at agent|agent withdrawal|withdrew cash|withdraw cash)\b/.test(all)) return acctOf('Cash ' + n);
    return '';
  }

  /* ---------- 2. categories: your rules, then past choices ---------- */
  const RULES = [[/pharm|chemist|dispensing/i, 'Medication'], [/\bpronto\b|pork city/i, 'Treat Eating Out'], [/butch|buchery|supermarket|chokamatt|naivas|leestar|quickmart|carrefour/i, 'Supermarket Shopping'],
    [/sport ?pesa|betika|odibet|mozzart|sportybet|1xbet|betway|shabiki|betin\b|kwikbet|helabet/i, 'Gambling'], [/\bkplc\b/i, 'Electricity'], [/tingg|direct pay/i, 'Wifi'], [/kiambu county|county gov|parking|ananas mall/i, 'Parking'], [/lexo energy|shell |rubis|totalenergies|service station|petrol/i, 'Fuel Purchase'], [/chania farm|feeds|agrovet/i, 'Animal Feeds']];
  let hc = { n: -1, map: null };
  const norm = s => String(s || '').toLowerCase().replace(/^(\d+ payments? · |\d+ × |fare\? · |from |sent to |paid: [^·]+· )/g, '').replace(/\s+\d+$/, '').replace(/[^a-z0-9 &'-]/g, ' ').replace(/\s+/g, ' ').trim();
  function histMap() {
    const L = K().allTx(); if (hc.n === L.length && hc.map) return hc.map;
    const m = new Map();
    L.forEach(t => {
      if (!(t.type === 'Expenses' || t.type === 'Income') || /L$/.test(t.id || '') || /transaction cost/i.test(t.note || '')) return;
      const k = norm(String(t.note || '').split(' · M-Pesa ')[0]); if (!k || k.length < 3 || /payments|×/.test(k)) return;
      const key = t.type + '|' + k, c = m.get(key) || {}; c[t.cat] = (c[t.cat] || 0) + 1; m.set(key, c);
    });
    hc = { n: L.length, map: m }; return m;
  }
  function catFor(party, T) {
    const p = String(party || ''); if (!p) return '';
    if (T !== 'Income') for (const [re, c] of RULES) if (re.test(p)) return c;
    const c = histMap().get((T || 'Expenses') + '|' + norm(p)); if (!c) return '';
    return Object.entries(c).sort((a, b) => b[1] - a[1])[0][0];
  }

  /* ---------- 3. cash you hold ---------- */
  function cashState() {
    const acct = ownCash(); if (!acct) return null;
    const bal = (K().savedBy('2000-01-01', '2999-12-31') || {})[acct] || 0;
    const lastOut = K().allTx().filter(t => t.type === 'Savings' && t.cat === acct && t.amt < 0 && /L$/.test(t.id || '')).reduce((a, t) => t.d > a ? t.d : a, '');
    const days = lastOut ? Math.round((Date.parse(today() + 'T12:00:00') - Date.parse(lastOut + 'T12:00:00')) / 864e5) : 99;
    return { acct, bal, days };
  }
  function drawCash() {
    const fx = $('fx-home'); if (!fx || !me()) return;
    let card = $('hb-cash');
    const st = cashState(), dis = LSg('kibubu-cashcard-' + me(), '') === today();
    const show = st && st.bal >= 100 && st.days >= 2 && !dis;
    if (!show) { if (card) card.remove(); return; }
    if (!card) {
      card = document.createElement('div'); card.id = 'hb-cash'; card.className = 'fx-card';
      fx.parentElement.insertBefore(card, fx);
      card.addEventListener('click', e => {
        const s2 = cashState(); if (!s2) return;
        if (e.target.closest('#hb-log')) K().openNew({ type: 'Expenses', acct: s2.acct });
        else if (e.target.closest('#hb-fix')) { const r = document.querySelector('#svpanel [data-acct="' + CSS.escape(s2.acct) + '"]'); if (r) r.click(); else if (window.KF && KF.reconcile) KF.reconcile(s2.acct); }
        else if (e.target.closest('#hb-later')) { LSs('kibubu-cashcard-' + me(), today()); card.remove(); }
      });
    }
    card.innerHTML = '<h3>Cash with you<small>' + esc(st.acct) + '</small></h3><p style="margin:0 0 10px">Kibubu thinks you hold <b>' + money(st.bal) + '</b> in cash' + (st.days < 99 ? ', and nothing has been logged from it for ' + st.days + ' days' : '') + '. What did it go on?</p><div class="btns" style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn red" id="hb-log">Log cash spending</button><button class="btn ghost" id="hb-fix">Count my cash</button><button class="btn ghost" id="hb-later">Later</button></div>';
  }

  /* ---------- 4. monthly M-Pesa statement check ---------- */
  const CODE = /\b(?=[A-Z0-9]{10}\b)(?=[A-Z0-9]*\d)(?=[A-Z0-9]*[A-Z])[A-Z0-9]{10}\b/g;
  function parseStatement(text) {
    const t = String(text).replace(/\u00a0/g, ' ').replace(/[ \t\r\n]+/g, ' ');
    const re = /\b([A-Z0-9]{10}) (\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}) (.+?) (Completed|Failed|Reversed|Cancelled|Expired) (-?[\d,]+\.\d{2}) (-?[\d,]+\.\d{2})(?= |$)/g;
    const out = []; let m;
    while ((m = re.exec(t))) {
      if (!/\d/.test(m[1]) || !/[A-Z]/.test(m[1])) continue;
      const det = m[3].replace(/Disclaimer:.*$/i, '').replace(/Receipt No\. Completion Time.*$/i, '').trim();
      out.push({ code: m[1], ts: m[2], d: m[2].slice(0, 10), det, st: m[4], amt: +m[5].replace(/,/g, ''), bal: +m[6].replace(/,/g, '') });
    }
    const nm = (t.match(/Customer Name:? ([A-Z][A-Z .'-]+?) Mobile/i) || [])[1] || '';
    return { recs: out, name: nm.trim() };
  }
  function party(det) {
    const m = det.match(/(?:Merchant Payment(?: Fuliza M-Pesa)?(?: Online)? to \d+ - |Pay Bill(?: Online)?(?: Fuliza M-Pesa)? to \d+ - |Customer Payment to Small Business to - \S+ |Customer Transfer(?: Fuliza MPesa)? to - \S+ |Funds received from - \S+ |Customer Withdrawal [Aa]t Agent Till(?: with Fuliza to)? \d+ - |Customer Send Money to Micro SME Business with Fuliza MPesa to - \S+ )(.*)/);
    let p = (m ? m[1] : det).trim().replace(/\s+\d+$/, '');
    if (!/Pesa Pap/i.test(p)) p = p.replace(/ Acc\..*$/, '');
    return p.slice(0, 60);
  }
  function kindOf(r) {
    const d = r.det, n = nameOf(me());
    if (/OverDraft of Credit Party|OD Loan Repayment|Fuliza/i.test(d) && !/Merchant|Pay Bill|Customer/.test(d)) return { skip: 'Fuliza' };
    if (/Charge/i.test(d) && r.amt < 0) return { fee: true };
    if (/M-Shwari Deposit|M-Shwari Lock/i.test(d)) return { type: 'Transfer', acct: ownMpesa(), cat: acctOf('M-Shwari ' + n), party: 'M-Shwari', how: 'To M-Shwari' };
    if (/M-Shwari Withdraw/i.test(d)) return { type: 'Transfer', acct: acctOf('M-Shwari ' + n), cat: ownMpesa(), party: 'M-Shwari', how: 'From M-Shwari' };
    if (/M-Shwari Loan/i.test(d)) return { skip: 'M-Shwari loan' };
    if (/Customer Withdrawal/i.test(d)) return { type: 'Transfer', acct: ownMpesa(), cat: ownCash(), party: party(d), how: 'Withdrawn' };
    if (/Deposit of Funds at Agent/i.test(d)) return { type: 'Transfer', acct: ownCash(), cat: ownMpesa(), party: 'Agent deposit', how: 'Deposited' };
    if (/Business Payment from/i.test(d) && /CO-?OP|149444/i.test(d) && acctOf('Yea Transaction Account') && me() === 'henry') return { type: 'Transfer', acct: acctOf('Yea Transaction Account'), cat: ownMpesa(), party: 'Co-op', how: 'From bank' };
    const p = party(d), partner = nameOf(other());
    if (r.amt < 0 && ((me() === 'henry' && /ESTHER (NDUUME )?MUMO/i.test(p)) || (me() === 'essie' && /HENRY (SHINDANO )?KAGURI/i.test(p)))) return { type: 'Transfer', acct: ownMpesa(), cat: acctOf('M-Pesa ' + partner), party: p, how: 'Sent to' };
    if (/Airtime|Bundle|Recharge/i.test(d)) return { type: 'Expenses', acct: ownMpesa(), cat: (K().APP.cats.Expenses || []).find(c => /airtime/i.test(c)) || '', party: 'Airtime', how: '' };
    if (r.amt > 0) return { type: 'Income', acct: ownMpesa(), cat: catFor(p, 'Income'), party: p, how: 'From' };
    return { type: 'Expenses', acct: ownMpesa(), cat: catFor(p, 'Expenses'), party: p, how: '' };
  }
  function check(parsed) {
    const R = parsed.recs.filter(r => r.st === 'Completed'); if (!R.length) return null;
    const from = R.reduce((a, r) => r.d < a ? r.d : a, '9999'), to = R.reduce((a, r) => r.d > a ? r.d : a, '');
    const byCode = new Map();
    R.forEach(r => { const g = byCode.get(r.code) || { code: r.code, d: r.d, ts: r.ts, main: null, fee: 0, extra: [] }; const k = kindOf(r); if (k.fee) g.fee += -r.amt; else if (!g.main) { g.main = r; g.k = k; } else g.extra.push(r); byCode.set(r.code, g); });
    const L = K().allTx(), seen = new Map();
    L.forEach(t => { const txt = (t.note || '') + ' ' + (t.story || ''); (txt.match(CODE) || []).forEach(c => { if (!seen.has(c)) seen.set(c, []); seen.get(c).push(t); }); });
    const own = ownMpesa(), missing = [], wrong = [], dup = [], fuliza = [];
    byCode.forEach(g => {
      if (!g.main) return;
      if (g.k.skip) { fuliza.push(g); return; }
      const hits = (seen.get(g.code) || []).filter(t => !/L$/.test(t.id || ''));
      const mains = hits.filter(t => !/transaction cost/i.test(t.note || '') && !/charges/i.test(t.cat || ''));
      if (!hits.length) { missing.push(g); return; }
      const solo = mains.filter(t => (String(t.note || '').match(CODE) || []).length === 1 && !/codes:/.test(t.story || ''));
      if (solo.length > 1) dup.push({ g, ts: solo });
      else if (solo.length === 1 && Math.abs(Math.abs(+solo[0].amt) - Math.abs(g.main.amt)) > 0.5) wrong.push({ g, t: solo[0] });
    });
    // uncoded entries that are probably these payments (same amount, within a day, from your M-Pesa)
    const claimed = new Set(), twins = [];
    missing.forEach(g => {
      if (g.k.type !== 'Expenses') return;
      const dd = Date.parse(g.d + 'T12:00:00');
      const t = L.find(x => x.type === 'Expenses' && !/L$/.test(x.id || '') && !claimed.has(x.id) && Math.abs(Math.abs(+x.amt) - Math.abs(g.main.amt)) < 0.5 && Math.abs(Date.parse(x.d + 'T12:00:00') - dd) <= 864e5 && !(String(x.note || '').match(CODE)) && ((K().linkOf(x.id) || {}).cat === own));
      if (t) { claimed.add(t.id); twins.push({ g, t }); }
    });
    const miss = missing.filter(g => !twins.some(x => x.g === g));
    // balance check at the end of the statement
    const last = R.slice().sort((a, b) => a.ts < b.ts ? 1 : -1)[0];
    const allBal = (K().savedBy('2000-01-01', '2999-12-31') || {})[own] || 0;
    const after = L.filter(t => t.type === 'Savings' && t.cat === own && t.d > to).reduce((a, t) => a + (+t.amt || 0), 0);
    const kb = Math.round((allBal - after) * 100) / 100;
    return { from, to, n: R.length, missing: miss, twins, wrong, dup, fuliza, stmtBal: last.bal, kibubuBal: kb, own };
  }
  const line = g => { const a = Math.abs(g.main.amt); return (g.main.amt < 0 ? '− ' : '+ ') + money(a) + (g.fee ? ' + ' + money(g.fee) + ' fee' : '') + ' · ' + (g.k.party || g.main.det).slice(0, 48); };
  async function logOne(g) {
    const k = g.k, note = (k.how && k.type !== 'Expenses' ? k.how + ' ' : '') + (k.party && k.party !== 'Airtime' ? k.party : k.party === 'Airtime' ? 'Airtime' : '') + ' · M-Pesa ' + g.code;
    const id = await K().addEntry({ type: k.type, cat: k.cat, amt: String(Math.abs(g.main.amt)), d: g.d, acct: k.acct, note: note.trim(), story: 'From M-Pesa statement' });
    if (g.fee > 0) await K().addEntry({ type: 'Expenses', cat: KF.feeCat(), amt: String(g.fee), d: g.d, acct: own(), note: 'Transaction cost · ' + (k.party || k.cat) + ' · M-Pesa ' + g.code });
    return id;
    function own() { return k.type === 'Transfer' ? k.acct : ownMpesa(); }
  }
  function openInSheet(g) {
    const k = g.k;
    K().openNew({ type: k.type, cat: k.cat || '', amt: String(Math.abs(g.main.amt)), d: g.d, acct: k.acct, note: ((k.how && k.type !== 'Expenses' ? k.how + ' ' : '') + (k.party || '') + ' · M-Pesa ' + g.code).trim(), story: 'From M-Pesa statement', smsFee: g.fee || 0, smsParty: (k.party || '').toUpperCase() });
  }
  async function linkTwin(x) {
    const t = x.t, data = Object.assign({}, t); delete data.id; delete data.pending;
    data.note = (t.note ? t.note + ' · ' : '') + 'M-Pesa ' + x.g.code;
    await K().writeTx(t.id, data);
    const est = K().allTx().find(y => (y.story || '').indexOf('Estimated M-Pesa fee for ' + t.id) === 0), fee = x.g.fee || 0;
    if (est) {   // the fee Kibubu estimated when it was typed becomes the real one
      const el = K().linkOf(est.id);
      if (fee > 0) {
        const ed = Object.assign({}, est); delete ed.id; delete ed.pending; ed.amt = fee; ed.note = 'Transaction cost · ' + (t.note || t.cat) + ' · M-Pesa ' + x.g.code; ed.story = '';
        await K().writeTx(est.id, ed);
        if (el) { const ld = Object.assign({}, el); delete ld.id; delete ld.pending; ld.amt = -fee; await K().writeTx(el.id, ld); }
      } else { await K().removeTx(est.id, 'No transaction cost on the statement'); if (el) await K().removeTx(el.id, 'No transaction cost on the statement'); }
    } else if (fee > 0 && !K().allTx().some(y => (y.note || '').includes(x.g.code) && /transaction cost/i.test(y.note || '')))
      await K().addEntry({ type: 'Expenses', cat: KF.feeCat(), amt: String(fee), d: t.d, acct: ownMpesa(), note: 'Transaction cost · ' + (t.note || t.cat) + ' · M-Pesa ' + x.g.code });
  }
  function results(res) {
    const sec = (title, sub, rows) => rows ? '<h4 style="margin:14px 0 4px">' + title + '</h4>' + (sub ? '<p style="margin:0 0 6px;color:var(--mute);font-size:13px">' + sub + '</p>' : '') + rows : '';
    const ok = !res.missing.length && !res.twins.length && !res.wrong.length && !res.dup.length;
    const diff = Math.round((res.stmtBal - res.kibubuBal) * 100) / 100;
    let h = '<h3>Statement check</h3><p style="margin:0 0 6px">' + esc(new Date(res.from + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) + ' to ' + esc(new Date(res.to + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })) + ' · ' + res.n + ' M-Pesa transactions · ' + esc(res.own) + '</p>';
    h += '<div class="fx-card" style="margin:8px 0"><b>' + (ok ? '✓ Everything on the statement is in Kibubu' : (res.missing.length + res.twins.length + res.wrong.length + res.dup.length) + ' to look at') + '</b><br><small>Balance on the statement: ' + money(res.stmtBal) + ' · in Kibubu: ' + money(res.kibubuBal) + (Math.abs(diff) < 1 ? ' ✓' : ' · off by ' + money(Math.abs(diff))) + '</small>' + (Math.abs(diff) >= 1 ? '<div style="margin-top:8px"><button class="btn ghost" id="sc-fix">Fix the balance (' + (diff > 0 ? 'add ' : 'take off ') + money(Math.abs(diff)) + ')</button></div>' : '') + '</div>';
    h += sec('Not in Kibubu (' + res.missing.length + ')', res.missing.length ? 'Tap Log to check it first, or log all with a category at once. The transaction cost is logged with each.' : '', res.missing.length ? res.missing.map((g, i) => '<div class="fx-al"><i>➕</i><div class="x"><b>' + esc(line(g)) + '</b><small>' + esc(g.d) + ' · ' + esc(g.code) + ' · ' + esc(g.k.type === 'Transfer' ? 'Transfer to ' + g.k.cat : g.k.cat || 'pick a category') + '</small></div><div class="go"><button data-sc-log="' + i + '">Log</button></div></div>').join('') + (res.missing.some(g => g.k.cat) ? '<div style="margin:8px 0"><button class="btn red" id="sc-all">Log all ' + res.missing.filter(g => g.k.cat).length + ' that have a category</button></div>' : '') : '');
    h += sec('Logged without its M-Pesa code (' + res.twins.length + ')', res.twins.length ? 'Same amount within a day. Link adds the code and the transaction cost, so nothing is logged twice.' : '', res.twins.length ? res.twins.map((x, i) => '<div class="fx-al"><i>🔗</i><div class="x"><b>' + esc(line(x.g)) + '</b><small>Your entry: ' + esc(x.t.cat) + ' ' + money(Math.abs(x.t.amt)) + ' on ' + esc(x.t.d) + (x.t.note ? ' · ' + esc(x.t.note.slice(0, 40)) : '') + '</small></div><div class="go"><button data-sc-tw="' + i + '">Link</button></div></div>').join('') + (res.twins.length > 1 ? '<div style="margin:8px 0"><button class="btn ghost" id="sc-twall">Link all ' + res.twins.length + '</button></div>' : '') : '');
    h += sec('Different amount (' + res.wrong.length + ')', res.wrong.length ? 'Open the entry and change it to match the statement.' : '', res.wrong.length ? res.wrong.map((x, i) => '<div class="fx-al bad"><i>≠</i><div class="x"><b>' + esc(x.g.code) + ': statement ' + money(Math.abs(x.g.main.amt)) + ', Kibubu ' + money(Math.abs(x.t.amt)) + '</b><small>' + esc(x.t.cat) + ' on ' + esc(x.t.d) + '</small></div><div class="go"><button data-sc-open="' + esc(x.t.id) + '">Open</button></div></div>').join('') : '');
    h += sec('Logged twice (' + res.dup.length + ')', res.dup.length ? 'The same M-Pesa code is on more than one entry. Open one and delete it if it is a copy.' : '', res.dup.length ? res.dup.map(x => '<div class="fx-al bad"><i>2×</i><div class="x"><b>' + esc(x.g.code) + ' · ' + money(Math.abs(x.g.main.amt)) + '</b><small>' + x.ts.map(t => esc(t.cat) + ' ' + esc(t.d)).join(' · ') + '</small></div><div class="go"><button data-sc-open="' + esc(x.ts[1].id) + '">Open</button></div></div>').join('') : '');
    if (res.fuliza.length) h += '<p style="color:var(--mute);font-size:13px;margin:12px 0 0">' + res.fuliza.length + ' Fuliza and M-Shwari loan lines are not listed: Kibubu counts Fuliza from its own messages, and loans are not spending.</p>';
    h += '<div class="btns" style="margin-top:12px"><button class="btn ghost" id="sc-x">Done</button></div>';
    K().dialog(h, close => {
      const again = () => { close(); const r2 = check(LAST.parsed); if (r2) results(r2); };
      $('sc-x').onclick = close;
      if ($('sc-fix')) $('sc-fix').onclick = async () => { await K().addEntry({ type: 'Savings', cat: res.own, amt: String(Math.abs(diff)), sign: diff > 0 ? 1 : -1, acct: '', d: res.to, note: 'Balance correction · M-Pesa statement to ' + res.to }); K().toast(res.own + ' now matches the statement'); again(); };
      document.querySelectorAll('[data-sc-log]').forEach(b => b.onclick = () => { const g = res.missing[+b.dataset.scLog]; close(); openInSheet(g); });
      if ($('sc-all')) $('sc-all').onclick = async () => { const L2 = res.missing.filter(g => g.k.cat && g.k.acct); for (const g of L2) await logOne(g); K().toast('Logged ' + L2.length + ' from the statement'); again(); };
      document.querySelectorAll('[data-sc-tw]').forEach(b => b.onclick = async () => { await linkTwin(res.twins[+b.dataset.scTw]); K().toast('Linked'); again(); });
      if ($('sc-twall')) $('sc-twall').onclick = async () => { for (const x of res.twins) await linkTwin(x); K().toast('Linked ' + res.twins.length); again(); };
      document.querySelectorAll('[data-sc-open]').forEach(b => b.onclick = () => { close(); const r = document.querySelector('.tx[data-id="' + CSS.escape(b.dataset.scOpen) + '"]'); if (r) r.click(); else K().toast('Find it in History: ' + b.dataset.scOpen); });
    });
  }
  const LAST = { parsed: null };
  let pdfLoad = null;
  function loadPdfJs() {
    if (window.pdfjsLib) return Promise.resolve(window.pdfjsLib);
    if (!pdfLoad) pdfLoad = new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'pdf.min.js'; s.onload = () => { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = 'pdf.worker.min.js'; ok(window.pdfjsLib); } catch (e) { no(e); } }; s.onerror = () => { pdfLoad = null; no(new Error('load')); }; document.head.appendChild(s); });
    return pdfLoad;
  }
  async function pdfText(buf, password) {
    const lib = await loadPdfJs();
    const doc = await lib.getDocument({ data: new Uint8Array(buf), password: password || undefined }).promise;
    let out = '';
    for (let i = 1; i <= doc.numPages; i++) {
      const pg = await doc.getPage(i), tc = await pg.getTextContent();
      let lastY = null;
      tc.items.forEach(it => { const y = Math.round(it.transform[5]); out += (lastY !== null && Math.abs(y - lastY) > 2 ? '\n' : ' ') + it.str; lastY = y; });
      out += '\n';
    }
    return out;
  }
  function statement() {
    if (!me()) return;
    if (!ownMpesa()) { K().toast('No M-Pesa account for ' + nameOf(me()) + ' in Kibubu'); return; }
    K().dialog('<h3>Statement check</h3><p>Upload your M-Pesa statement (the PDF from M-Pesa, or its text). Kibubu compares every transaction with what you logged in <b>' + esc(ownMpesa()) + '</b>: what is missing, logged twice or a different amount, and whether the balance matches. Nothing changes until you tap a button.</p><p style="font-size:13px;color:var(--mute)">Get it from the M-Pesa app (Statements), or dial *334#. Check only your own statement. The file stays on this device.</p><div class="fx-form"><input type="file" id="sc-f" accept="application/pdf,.pdf,.txt,text/plain"><label for="sc-p" style="margin-top:8px">PDF password (often your ID number), if it asks</label><input id="sc-p" type="password" autocomplete="off"><p id="sc-e" style="color:var(--red);min-height:18px;margin:6px 0"></p></div><div class="btns"><button class="btn red" id="sc-go">Check it</button><button class="btn ghost" id="sc-c">Cancel</button></div>', close => {
      $('sc-c').onclick = close;
      $('sc-go').onclick = async () => {
        const f = $('sc-f').files && $('sc-f').files[0]; if (!f) { $('sc-e').textContent = 'Choose the statement file first.'; return; }
        $('sc-go').disabled = true; $('sc-e').textContent = 'Reading…';
        try {
          let text;
          if (/pdf$/i.test(f.name) || f.type === 'application/pdf') {
            try { text = await pdfText(await f.arrayBuffer(), $('sc-p').value.trim()); }
            catch (e) { $('sc-go').disabled = false; $('sc-e').textContent = e && /password/i.test(e.name + ' ' + e.message) ? ($('sc-p').value ? 'That password did not open it. Try again.' : 'This PDF has a password. Type it above (often your ID number).') : 'Could not read this PDF. Try again, or upload its text.'; return; }
          } else text = await f.text();
          const parsed = parseStatement(text);
          if (!parsed.recs.length) { $('sc-go').disabled = false; $('sc-e').textContent = 'No M-Pesa transactions found in this file.'; return; }
          const n = nameOf(me()).toUpperCase();
          if (parsed.name && n && parsed.name.toUpperCase().indexOf(n) < 0 && !(me() === 'essie' && /ESTHER/i.test(parsed.name))) { $('sc-go').disabled = false; $('sc-e').textContent = 'This statement is for ' + parsed.name + '. Check only your own statement.'; return; }
          LAST.parsed = parsed; close(); const res = check(parsed); if (res) results(res);
        } catch (e) { $('sc-go').disabled = false; $('sc-e').textContent = 'Something went wrong reading the file.'; }
      };
    });
  }

  setInterval(() => { if (!document.hidden && me()) { try { drawCash(); } catch (e) {} } }, 4000);
  window.KH = { ownTarget, catFor, statement, parseStatement, check, cashState, drawCash, _test: { kindOf, party, norm } };
})();
