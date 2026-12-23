/* Kibubu money plan (31.0): bills and due dates, savings goals, Fuliza, monthly report, overspend alerts.
   Everything shared between Henry and Essie lives in synced settings: 'bills', 'goals', 'fuliza:<who>'. */
(() => {
  const K = () => window.K, $ = id => document.getElementById(id);
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
  const S = () => K().S, esc = s => K().esc(String(s == null ? '' : s)), fmt = n => K().fmt(Math.round((+n || 0) * 100) / 100), kes = n => 'KES ' + fmt(n);
  const setv = k => ((S().set || {})[k] || {}).v;
  const today = () => K().todayStr(), ymNow = () => today().slice(0, 7);
  const pad = n => String(n).padStart(2, '0'), iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const dOf = s => new Date(s + 'T12:00:00'), ord = n => n + ([, 'st', 'nd', 'rd'][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || 'th');
  const name = w => (K().PEOPLE[w] || {}).name || (w === 'both' ? 'Both' : w);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const monthLabel = ym => new Date(ym + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' });
  const addM = (ym, n) => { const d = new Date(ym + '-01T12:00:00'); d.setMonth(d.getMonth() + n); return d.getFullYear() + '-' + pad(d.getMonth() + 1); };
  const mains = () => K().allTx().filter(t => !K().isLinked(t));

  /* ---------------- bills ---------------- */
  function defBills() {
    const p = K().planOf(ymNow(), 'Expenses');
    return [
      { id: 'rent', name: 'Rent', cat: 'Rent', amt: +p.Rent || 0, due: 5, days: [1, 2, 3, 4], match: ['RENT'], who: 'henry' },
      { id: 'water', name: 'Water', cat: 'Water', amt: +p.Water || 0, due: 5, days: [1, 2, 3, 4], match: ['WATER'], who: 'henry' },
      { id: 'kplc', name: 'KPLC', cat: 'Electricity', amt: +p.Electricity || 0, due: 5, days: [1, 2, 3, 4], match: ['KPLC', 'KENYA POWER', '888880'], who: 'henry' },
      { id: 'wifi', name: 'Wifi', cat: 'Wifi', amt: +p.Wifi || 0, due: 10, days: [7, 8, 9], match: ['SAFARICOM HOME', 'ZUKU', 'FAIBA', 'WIFI', 'FIBRE'], who: 'henry' }
    ];
  }
  const bills = () => { const b = setv('bills'); return Array.isArray(b) ? b : defBills(); };
  // the cycle a payment counts for: from 15 days before the due date to 15 days after it (so early rent on the 28th counts for the 5th)
  function cycle(b, ref) {
    const r = dOf(ref || today()); let due = new Date(r.getFullYear(), r.getMonth(), b.due, 12);
    if (r - due > 15 * 864e5) due = new Date(r.getFullYear(), r.getMonth() + 1, b.due, 12);
    return { due, from: iso(new Date(due - 15 * 864e5)), to: iso(new Date(+due + 15 * 864e5)) };
  }
  function billStatus(b, ref) {
    const c = cycle(b, ref), pays = mains().filter(t => t.type === 'Expenses' && t.cat === b.cat && t.d >= c.from && t.d < c.to);
    const paid = pays.reduce((a, t) => a + Math.abs(t.amt), 0), amt = +b.amt || 0, left = Math.max(0, Math.round((amt - paid) * 100) / 100);
    const daysTo = Math.round((c.due - dOf(ref || today())) / 864e5);
    return { c, paid, amt, left, done: amt > 0 ? left <= 0 : paid > 0, daysTo, pays };
  }
  function billCatFor(p) {
    const hay = ((p.party || '') + ' ' + (p.how || '') + ' ' + (p.raw || '')).toUpperCase();
    const b = bills().find(x => (x.match || []).some(m => m && hay.includes(String(m).toUpperCase())));
    return b ? b.cat : '';
  }

  /* ---------------- goals ---------------- */
  const goals = () => { const g = setv('goals'); return Array.isArray(g) ? g : []; };
  function goalStatus(g) {
    const cur = g.acct ? (K().savedBy('2000-01-01', today())[g.acct] || 0) : (+g.saved || 0);
    const target = +g.target || 0, ym = ymNow(), by = g.by || ym;
    let months = 1; for (let m = ym; m < by && months < 600; m = addM(m, 1)) months++;
    const left = Math.max(0, target - cur), per = left / months, pct = target ? Math.min(100, cur / target * 100) : 0;
    return { cur, target, left, per, pct, months };
  }

  /* ---------------- Fuliza ---------------- */
  const num = s => +String(s || 0).replace(/,/g, '');
  const AMT = '([\\d,]+(?:\\.\\d{1,2})?)';
  function parseFuliza(text) {
    const t = String(text || '').replace(/\s+/g, ' ').trim(); if (!/fuliza/i.test(t)) return null;
    const code = (t.match(/^([A-Z0-9]{10})\b/) || [])[1] || '';
    let m = t.match(new RegExp('Fuliza M-?PESA amount is Ksh\\s?' + AMT, 'i'));
    if (m) {
      const fee = num((t.match(new RegExp('Access Fee charged(?: is)? Ksh\\s?' + AMT, 'i')) || [])[1]);
      const out = num((t.match(new RegExp('outstanding amount is Ksh\\s?' + AMT, 'i')) || [])[1]);
      const dm = t.match(/due on (\d{1,2})\/(\d{1,2})\/(\d{2,4})/i);
      const due = dm ? (dm[3].length === 2 ? '20' + dm[3] : dm[3]) + '-' + pad(+dm[2]) + '-' + pad(+dm[1]) : '';
      return { fz: 'draw', code, amt: num(m[1]), fee, out, due };
    }
    m = t.match(new RegExp('Ksh\\s?' + AMT + ' from your M-?PESA has been used to (fully|partially) pay your outstanding Fuliza', 'i'));
    if (m) return { fz: 'repay', code, amt: num(m[1]), full: /fully/i.test(m[2]), limit: num((t.match(new RegExp('Fuliza M-?PESA limit is Ksh\\s?' + AMT, 'i')) || [])[1]) };
    return null;
  }
  const fzKey = () => 'fuliza:' + S().who;
  const fzState = w => Object.assign({ out: 0, due: '', limit: 0, fees: {}, log: [] }, setv('fuliza:' + (w || S().who)) || {});
  function applyFuliza(fz) {
    if (!fz || !S().who) return;
    const st = fzState(), id = fz.code || (fz.fz + fz.amt + fz.out);
    if (st.log.some(x => x.id === id)) return;
    const ym = ymNow();
    if (fz.fz === 'draw') { st.out = fz.out || (st.out + fz.amt + fz.fee); if (fz.due) st.due = fz.due; st.fees[ym] = Math.round(((st.fees[ym] || 0) + fz.fee) * 100) / 100; }
    else { st.out = fz.full ? 0 : Math.max(0, Math.round((st.out - fz.amt) * 100) / 100); if (fz.limit) st.limit = fz.limit; if (!st.out) st.due = ''; }
    st.log = [{ id, t: Date.now(), d: today(), kind: fz.fz, amt: fz.amt, fee: fz.fee || 0, out: st.out }].concat(st.log).slice(0, 40);
    K().setSetting(fzKey(), st);
  }

  /* ---------------- overspend alerts (80% and 100%) ---------------- */
  function checkBudget() {
    try {
      if (!S().who || !$('lock') || !$('lock').hidden || !window.KibubuGo) return;
      if (S().who === 'henry' && !Array.isArray(setv('bills')) && KibubuGo.Cloud.state().last) K().setSetting('bills', defBills());   // only after a sync, so a fresh phone never overwrites saved bills   // so the server can send the reminders
      const ym = ymNow(), plan = K().planOf(ym, 'Expenses'), act = K().agg(ym, 'Expenses'), billCats = new Set(bills().map(b => b.cat));
      const seen = LS.get('kibubu-al', {}), first = LS.get('kibubu-al-init', '') !== ym;
      const now = dOf(today()), left = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() - now.getDate();
      const daysTxt = left === 0 ? 'on the last day of the month' : 'with ' + left + (left === 1 ? ' day' : ' days') + ' to go';
      Object.keys(plan).forEach(c => {
        const p = +plan[c] || 0, a = +act[c] || 0; if (p <= 0) return;
        const pct = a / p, isBill = billCats.has(c);
        const lvl = isBill ? (pct > 1.0001 ? 101 : 0) : (pct > 1.0001 ? 101 : pct >= 1 ? 100 : pct >= .8 ? 80 : 0);
        if (!lvl) return;
        const key = ym + '|' + c + '|' + lvl; if (seen[key]) return;
        [80, 100, 101].filter(l => l <= lvl).forEach(l => seen[ym + '|' + c + '|' + l] = 1);
        if (first) return;   // first look this month on this phone: learn quietly, don't flood
        let title, body;
        if (lvl === 80) { title = c + ' is at ' + Math.round(pct * 100) + '% ' + daysTxt; body = pick(['KES ' + fmt(a) + ' of ' + fmt(p) + ' used. Easy does it.', 'KES ' + fmt(a) + ' of ' + fmt(p) + ' used. Worth a glance before the next spend.', 'KES ' + fmt(a) + ' of ' + fmt(p) + ' gone. Pace it and it will last.']); }
        else if (lvl === 100) { title = c + ' has hit its budget'; body = 'KES ' + fmt(a) + ' of ' + fmt(p) + ' spent, ' + (left ? left + (left === 1 ? ' day' : ' days') + ' left. ' : '') + pick(['Kibubu will not stop you, but now you know.', 'Anything more comes from somewhere else.', 'From here, every shilling is extra.']); }
        else { title = c + ' is over budget'; body = 'KES ' + fmt(a) + ' spent against ' + fmt(p) + ', KES ' + fmt(a - p) + ' over. ' + pick(['Time to borrow from another line, or tighten up.', 'Worth deciding where the extra comes from.', 'Kibubu noticed so you do not have to.']); }
        KibubuGo.Cloud.op('alert', { akey: key, title, body, to: 'both', url: './?budget=1' }).catch(() => {});
      });
      LS.set('kibubu-al', Object.fromEntries(Object.entries(seen).filter(([k]) => k >= addM(ym, -1))));
      LS.set('kibubu-al-init', ym);
    } catch (e) {}
  }
  setInterval(() => { if (!document.hidden) checkBudget(); }, 20000);

  /* ---------------- monthly report ---------------- */
  function report(ym) {
    const prev = addM(ym, -1), plan = K().planOf(ym, 'Expenses'), act = K().agg(ym, 'Expenses'), pAct = K().agg(prev, 'Expenses');
    const tot = o => Object.values(o).reduce((a, v) => a + (+v || 0), 0);
    const spent = tot(act), budget = tot(plan), spentPrev = tot(pAct), income = tot(K().agg(ym, 'Income'));
    const last = new Date(+ym.slice(0, 4), +ym.slice(5), 0).getDate(), sv = K().savedBy(ym + '-01', ym + '-' + pad(last));
    const saved = Object.values(sv).reduce((a, v) => a + Math.max(0, v), 0) - 0;
    const top = Object.entries(act).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const over = Object.keys(plan).filter(c => (+act[c] || 0) > (+plan[c] || 0) + .01 && +plan[c] > 0).map(c => [c, +act[c] - +plan[c]]).sort((a, b) => b[1] - a[1]).slice(0, 5);
    const fees = ['henry', 'essie'].reduce((a, w) => a + (fzState(w).fees[ym] || 0), 0);
    const bl = bills().map(b => { const s = billStatus(b, ym + '-' + pad(Math.min(b.due, last))); return [b, s]; });
    return { ym, prev, spent, budget, spentPrev, income, saved, top, over, fees, bl, goals: goals().map(g => [g, goalStatus(g)]) };
  }
  function reportHtml(R) {
    const ch = R.spentPrev ? Math.round((R.spent - R.spentPrev) / R.spentPrev * 100) : null, bar = (v, max) => '<span class="mpbar"><i style="width:' + Math.min(100, max ? v / max * 100 : 0) + '%"></i></span>';
    let h = '<div class="mpcard"><div class="mpbig">' + kes(R.spent) + '<small> spent of ' + kes(R.budget) + ' budgeted</small></div>' + bar(R.spent, R.budget)
      + '<div class="mprow"><span>Income</span><b>' + kes(R.income) + '</b></div><div class="mprow"><span>Saved</span><b>' + kes(R.saved) + '</b></div>'
      + (ch === null ? '' : '<div class="mprow"><span>vs ' + esc(monthLabel(R.prev)) + '</span><b>' + (ch > 0 ? '▲ ' + ch + '% more' : ch < 0 ? '▼ ' + (-ch) + '% less' : 'the same') + '</b></div>') + '</div>';
    h += '<h4>Biggest spends</h4><div class="mpcard">' + (R.top.length ? R.top.map(([c, v]) => '<div class="mprow"><span>' + esc(c) + '</span><b>' + kes(v) + '</b></div>' + bar(v, R.top[0][1])).join('') : '<p class="mpmute">Nothing logged yet.</p>') + '</div>';
    if (R.over.length) h += '<h4>Over budget</h4><div class="mpcard">' + R.over.map(([c, v]) => '<div class="mprow"><span>' + esc(c) + '</span><b class="neg">+' + kes(v) + '</b></div>').join('') + '</div>';
    h += '<h4>Bills</h4><div class="mpcard">' + R.bl.map(([b, s]) => '<div class="mprow"><span>' + esc(b.name) + ' <small class="mpmute">(due ' + s.c.due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ')</small></span><b>' + (s.done ? '✓ paid ' + kes(s.paid) : s.paid ? kes(s.paid) + ' of ' + kes(s.amt) : 'not paid') + '</b></div>').join('') + '</div>';
    if (R.goals.length) h += '<h4>Savings goals</h4><div class="mpcard">' + R.goals.map(([g, s]) => '<div class="mprow"><span>' + esc(g.name) + '</span><b>' + Math.round(s.pct) + '%</b></div>' + bar(s.cur, s.target)).join('') + '</div>';
    if (R.fees) h += '<h4>Fuliza</h4><div class="mpcard"><div class="mprow"><span>Fees paid this month</span><b>' + kes(R.fees) + '</b></div></div>';
    return h;
  }
  /* a small one-page PDF, drawn by hand (no libraries) */
  function reportPdf(R) {
    const lat = s => String(s).replace(/[–—]/g, '-').replace(/[▲]/g, '+').replace(/[▼]/g, '-').replace(/✓/g, 'paid:').replace(/[^\x20-\x7e]/g, '');
    const pe = s => lat(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const ops = []; let y = 800;
    const text = (x, yy, s, size, bold, rgb) => ops.push((rgb ? rgb.join(' ') + ' rg ' : '0.1 0.1 0.1 rg ') + 'BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + x + ' ' + yy + ' Td (' + pe(s) + ') Tj ET');
    const rect = (x, yy, w, h, rgb) => ops.push(rgb.join(' ') + ' rg ' + x + ' ' + yy + ' ' + w + ' ' + h + ' re f');
    const row = (l, r, bold) => { text(48, y, l, 11, bold); text(400, y, r, 11, true); y -= 17; };
    const head = s => { y -= 8; text(48, y, s, 13, true, [0.85, 0.2, 0.15]); y -= 18; };
    text(48, y, 'Kibubu - ' + monthLabel(R.ym) + ' report', 20, true); y -= 20;
    text(48, y, 'Henry & Essie - made ' + new Date().toLocaleDateString('en-GB'), 10, false, [0.45, 0.45, 0.45]); y -= 26;
    row('Spent', kes(R.spent), true); rect(48, y + 6, 500, 7, [0.9, 0.9, 0.9]); rect(48, y + 6, Math.min(500, R.budget ? R.spent / R.budget * 500 : 0), 7, R.spent > R.budget ? [0.85, 0.2, 0.15] : [0.13, 0.55, 0.35]); y -= 10;
    row('Budgeted', kes(R.budget)); row('Income', kes(R.income)); row('Saved', kes(R.saved));
    if (R.spentPrev) row('Spent in ' + monthLabel(R.prev), kes(R.spentPrev));
    head('Biggest spends'); R.top.forEach(([c, v]) => { row(c, kes(v)); rect(48, y + 9, Math.max(2, v / (R.top[0][1] || 1) * 300), 4, [0.3, 0.3, 0.3]); y -= 4; });
    if (R.over.length) { head('Over budget'); R.over.forEach(([c, v]) => row(c, '+' + kes(v))); }
    head('Bills'); R.bl.forEach(([b, s]) => row(b.name + ' (due ' + s.c.due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ')', s.done ? 'paid ' + kes(s.paid) : s.paid ? kes(s.paid) + ' of ' + kes(s.amt) : 'not paid'));
    if (R.goals.length) { head('Savings goals'); R.goals.forEach(([g, s]) => row(g.name + ' (' + kes(s.target) + ' by ' + monthLabel(g.by) + ')', Math.round(s.pct) + '%')); }
    if (R.fees) { head('Fuliza'); row('Fees paid', kes(R.fees)); }
    const content = ops.join('\n'), objs = [];
    objs.push('<< /Type /Catalog /Pages 2 0 R >>');
    objs.push('<< /Type /Pages /Kids [3 0 R] /Count 1 >>');
    objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R /F2 5 0 R >> >> /Contents 6 0 R >>');
    objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
    objs.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
    objs.push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
    let pdf = '%PDF-1.4\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([pdf], { type: 'application/pdf' });
  }
  async function savePdf(R) {
    const blob = reportPdf(R), fname = 'Kibubu ' + monthLabel(R.ym) + ' report.pdf';
    try { const f = new File([blob], fname, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: fname }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }

  /* ---------------- the screen ---------------- */
  const css = document.createElement('style');
  css.textContent = `
  #mp{position:fixed;inset:0;z-index:57;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
  #mp[hidden]{display:none}
  #mp header{display:flex;align-items:center;gap:10px;padding:14px 16px 4px}
  #mp header b{font:800 26px/1 var(--fh);flex:1;letter-spacing:-.01em}
  #mp header button{width:40px;height:40px;border-radius:50%;background:var(--card);font-size:18px;color:var(--ink)}
  .mptabs{display:flex;gap:8px;overflow-x:auto;padding:8px 16px 10px;scrollbar-width:none;flex:none}
  .mptabs button{flex:none;min-height:40px;padding:0 16px;border-radius:999px;background:var(--card);color:var(--ink);font-weight:700;box-shadow:inset 0 0 0 1px var(--line)}
  .mptabs button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}
  .mpbody{flex:1;overflow-y:auto;padding:2px 16px 28px;overscroll-behavior:contain}
  .mpbody h4{margin:18px 2px 8px;font:800 12px/1 var(--fb);letter-spacing:.12em;text-transform:uppercase;color:var(--mute)}
  .mpcard{background:var(--card);border-radius:18px;padding:14px;box-shadow:inset 0 0 0 1px var(--line);margin-bottom:10px}
  .mprow{display:flex;justify-content:space-between;gap:12px;align-items:baseline;padding:5px 0;font-size:14.5px}
  .mprow b{font-variant-numeric:tabular-nums;text-align:right}
  .mprow .neg,.mpcard .neg{color:var(--neg,#c2362b)}
  .mpbig{font:800 26px/1.1 var(--fh);margin-bottom:8px}.mpbig small{display:block;font:500 13px/1.4 var(--fb);color:var(--mute);margin-top:4px}
  .mpbar{display:block;height:8px;border-radius:8px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden;margin:4px 0 8px}
  .mpbar i{display:block;height:100%;border-radius:8px;background:var(--pos,#1a7f4b)}
  .mpbill{display:flex;gap:12px;align-items:center;width:100%;text-align:left;color:var(--ink);padding:12px 0;border-bottom:1px solid var(--line)}
  .mpbill:last-child{border-bottom:0}
  .mpbill .x{flex:1;min-width:0}.mpbill b{display:block;font-size:15.5px}.mpbill small{color:var(--mute);font-size:12.5px}
  .mptag{flex:none;font-size:12px;font-weight:800;padding:5px 10px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--line)}
  .mptag.ok{background:var(--pos,#1a7f4b);color:#fff;box-shadow:none}.mptag.due{background:var(--red);color:var(--on-acc,#111);box-shadow:none}
  .mpmute{color:var(--mute);font-size:13.5px;margin:6px 2px}
  .mpadd{width:100%;min-height:48px;border-radius:14px;color:var(--ink);box-shadow:inset 0 0 0 1.5px dashed var(--line);font-weight:700;margin-top:6px}
  .mpform{display:grid;grid-template-columns:1fr 1fr;gap:10px}.mpform label{display:grid;gap:4px;font-size:13px;font-weight:600}.mpform .w{grid-column:1/-1}
  .mpform input,.mpform select{min-height:44px;border-radius:12px;border:0;background:var(--bg);color:var(--ink);padding:0 12px;font:500 15px var(--fb);box-shadow:inset 0 0 0 1px var(--line)}
  .mpbtns{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
  .mpbtns button{flex:1;min-height:44px;border-radius:12px;font-weight:700;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
  .mpbtns .pri{background:var(--red);color:var(--on-acc,#111);box-shadow:none}`;
  document.head.appendChild(css);
  const P = document.createElement('section'); P.id = 'mp'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Money plan');
  P.innerHTML = '<header><b>Money plan</b><button id="mp-x" aria-label="Close">✕</button></header><div class="mptabs" id="mp-tabs"></div><div class="mpbody" id="mp-body"></div>';
  document.body.appendChild(P);
  let tab = 'bills', rym = null, edit = null;
  const TABS = [['bills', 'Bills'], ['goals', 'Goals'], ['fuliza', 'Fuliza'], ['report', 'Report']];
  function open(t, arg) { tab = t || tab; if (t === 'report') rym = arg || addM(ymNow(), -1); edit = null; P.hidden = false; draw(); }
  function close() { if (edit) { edit = null; draw(); return; } P.hidden = true; }
  $('mp-x').onclick = close;
  function draw() {
    $('mp-tabs').innerHTML = TABS.map(([k, l]) => '<button data-t="' + k + '" aria-pressed="' + (k === tab) + '">' + l + '</button>').join('');
    $('mp-tabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { tab = b.dataset.t; edit = null; if (tab === 'report' && !rym) rym = addM(ymNow(), -1); draw(); });
    const B = $('mp-body'); B.innerHTML = tab === 'bills' ? billsHtml() : tab === 'goals' ? goalsHtml() : tab === 'fuliza' ? fulizaHtml() : reportTab();
    bind(B); B.scrollTop = 0;
  }
  const cats = () => (K().APP.cats || {}).Expenses || [];
  const savingsAccts = () => ((K().APP.cats || {}).Savings || []);
  function billsHtml() {
    if (edit && edit.kind === 'bill') return billForm(edit.v);
    const L = bills();
    return '<p class="mpmute">Kibubu reminds whoever pays each bill on its reminder days until it is paid. Pay early and the reminders stop; pay part and they continue with the balance. An M-Pesa payment that matches a bill is filed under it.</p><div class="mpcard">'
      + L.map((b, i) => { const s = billStatus(b), due = s.c.due;
        const sub = (s.done ? 'Paid ' + kes(s.paid) : s.paid ? kes(s.paid) + ' paid · ' + kes(s.left) + ' left' : kes(s.amt) + ' · not paid yet') + ' · due ' + due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' · reminders on the ' + (b.days || []).map(ord).join(', ') + ' · ' + esc(name(b.who));
        return '<button class="mpbill" data-bi="' + i + '"><span class="x"><b>' + esc(b.name) + '</b><small>' + sub + '</small></span><span class="mptag ' + (s.done ? 'ok' : s.daysTo <= 4 ? 'due' : '') + '">' + (s.done ? '✓ Paid' : s.daysTo < 0 ? 'Late' : s.daysTo === 0 ? 'Today' : s.daysTo + ' d') + '</span></button>'; }).join('')
      + '</div><button class="mpadd" id="mp-addb">+ Add a bill or subscription</button>';
  }
  function billForm(b) {
    const c = cats();
    return '<div class="mpcard"><div class="mpform">'
      + '<label class="w">Name<input id="bf-n" value="' + esc(b.name || '') + '" placeholder="e.g. Netflix"></label>'
      + '<label>Budget line<select id="bf-c">' + c.map(x => '<option' + (x === b.cat ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>'
      + '<label>Amount (KES)<input id="bf-a" inputmode="decimal" value="' + (b.amt || '') + '"></label>'
      + '<label>Due day of month<input id="bf-d" inputmode="numeric" value="' + (b.due || '') + '"></label>'
      + '<label>Remind on days<input id="bf-r" value="' + (b.days || []).join(', ') + '" placeholder="1, 2, 3, 4"></label>'
      + '<label class="w">M-Pesa words to match<input id="bf-m" value="' + esc((b.match || []).join(', ')) + '" placeholder="e.g. KPLC, 888880"></label>'
      + '<label class="w">Who pays<select id="bf-w"><option value="henry"' + (b.who === 'henry' ? ' selected' : '') + '>Henry</option><option value="essie"' + (b.who === 'essie' ? ' selected' : '') + '>Essie</option><option value="both"' + (b.who === 'both' ? ' selected' : '') + '>Both</option></select></label>'
      + '</div><div class="mpbtns">' + (edit.i >= 0 ? '<button id="bf-del">Remove</button>' : '') + '<button id="bf-x">Cancel</button><button class="pri" id="bf-s">Save</button></div></div>';
  }
  function goalsHtml() {
    if (edit && edit.kind === 'goal') return goalForm(edit.v);
    const G = goals();
    return (G.length ? G.map((g, i) => { const s = goalStatus(g);
      return '<div class="mpcard" data-gi="' + i + '" role="button"><div class="mprow"><span><b style="font-size:16px">' + esc(g.name) + '</b></span><b>' + Math.round(s.pct) + '%</b></div><span class="mpbar"><i style="width:' + s.pct + '%"></i></span>'
        + '<div class="mprow"><span>' + kes(s.cur) + ' of ' + kes(s.target) + '</span><b>by ' + esc(monthLabel(g.by)) + '</b></div>'
        + '<p class="mpmute" style="margin:4px 0 0">' + (s.left <= 0 ? 'Done. Nicely handled.' : 'Set aside ' + kes(Math.ceil(s.per)) + ' a month for ' + s.months + (s.months === 1 ? ' month' : ' months') + ' to get there.') + (g.acct ? ' Tracks ' + esc(g.acct) + '.' : '') + '</p></div>'; }).join('')
      : '<p class="mpmute">No goals yet. Give your savings a destination, for example an emergency fund of KES 100,000 by June.</p>')
      + '<button class="mpadd" id="mp-addg">+ Add a savings goal</button>';
  }
  function goalForm(g) {
    const A = savingsAccts();
    return '<div class="mpcard"><div class="mpform">'
      + '<label class="w">Goal<input id="gf-n" value="' + esc(g.name || '') + '" placeholder="Emergency fund"></label>'
      + '<label>Target (KES)<input id="gf-t" inputmode="decimal" value="' + (g.target || '') + '"></label>'
      + '<label>By (month)<input id="gf-b" type="month" value="' + esc(g.by || addM(ymNow(), 6)) + '"></label>'
      + '<label class="w">Counts the balance of<select id="gf-a"><option value="">Nothing (I will type what is saved)</option>' + A.map(x => '<option' + (x === g.acct ? ' selected' : '') + '>' + esc(x) + '</option>').join('') + '</select></label>'
      + '<label class="w">Already saved (only if no account is chosen)<input id="gf-s" inputmode="decimal" value="' + (g.saved || '') + '"></label>'
      + '</div><div class="mpbtns">' + (edit.i >= 0 ? '<button id="gf-del">Remove</button>' : '') + '<button id="gf-x">Cancel</button><button class="pri" id="gf-ok">Save</button></div></div>';
  }
  function fulizaHtml() {
    return ['henry', 'essie'].map(w => { const st = fzState(w), ym = ymNow(), feesNow = st.fees[ym] || 0, feesPrev = st.fees[addM(ym, -1)] || 0;
      const dueIn = st.due ? Math.round((dOf(st.due) - dOf(today())) / 864e5) : null;
      return '<h4>' + esc(name(w)) + '</h4><div class="mpcard"><div class="mpbig' + (st.out ? ' neg' : '') + '">' + kes(st.out) + '<small>' + (st.out ? 'owed on Fuliza' + (st.due ? ', due ' + dOf(st.due).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + (dueIn !== null ? ' (' + (dueIn < 0 ? 'overdue' : dueIn === 0 ? 'today' : 'in ' + dueIn + ' days') + ')' : '') : '') : 'Nothing owed on Fuliza. Lovely.') + '</small></div>'
        + '<div class="mprow"><span>Fees this month</span><b>' + kes(feesNow) + '</b></div><div class="mprow"><span>Fees last month</span><b>' + kes(feesPrev) + '</b></div>' + (st.limit ? '<div class="mprow"><span>Fuliza limit</span><b>' + kes(st.limit) + '</b></div>' : '')
        + (st.log.length ? '<p class="mpmute" style="margin-top:8px">' + st.log.slice(0, 5).map(x => esc(x.d) + ': ' + (x.kind === 'draw' ? 'borrowed ' + kes(x.amt) + (x.fee ? ' (fee ' + kes(x.fee) + ')' : '') : 'repaid ' + kes(x.amt))).join('<br>') + '</p>' : '') + '</div>'; }).join('')
      + '<p class="mpmute">Kibubu reads Fuliza messages as they arrive. The fee goes to M-Pesa on hold for you to approve (under Fuliza). Repayments are not new spending, because the original payment is already logged, so they only lower what you owe.</p>';
  }
  function reportTab() {
    const ym = rym || addM(ymNow(), -1), R = report(ym), opts = [0, -1, -2, -3, -4, -5].map(n => addM(ymNow(), n));
    return '<div class="mpbtns" style="margin-top:0"><select id="rp-m" style="flex:2;min-height:44px;border-radius:12px;border:0;background:var(--card);color:var(--ink);padding:0 12px;font:600 15px var(--fb);box-shadow:inset 0 0 0 1px var(--line)">' + opts.map(m => '<option value="' + m + '"' + (m === ym ? ' selected' : '') + '>' + monthLabel(m) + (m === ymNow() ? ' (so far)' : '') + '</option>').join('') + '</select><button class="pri" id="rp-pdf">Save PDF</button></div>' + reportHtml(R);
  }
  function saveList(key, list, note) { K().setSetting(key, list); K().toast(note); }
  function bind(B) {
    B.querySelectorAll('[data-bi]').forEach(b => b.onclick = () => { const i = +b.dataset.bi; edit = { kind: 'bill', i, v: Object.assign({}, bills()[i]) }; draw(); });
    if ($('mp-addb')) $('mp-addb').onclick = () => { edit = { kind: 'bill', i: -1, v: { id: 'b' + Date.now().toString(36), name: '', cat: 'Wifi', amt: '', due: 10, days: [7, 8, 9], match: [], who: S().who } }; draw(); };
    if ($('bf-s')) {
      $('bf-x').onclick = () => { edit = null; draw(); };
      $('bf-s').onclick = () => {
        const days = $('bf-r').value.split(/[^0-9]+/).map(Number).filter(n => n >= 1 && n <= 31), due = Math.min(31, Math.max(1, +$('bf-d').value || 1));
        const v = Object.assign(edit.v, { name: $('bf-n').value.trim() || $('bf-c').value, cat: $('bf-c').value, amt: +String($('bf-a').value).replace(/,/g, '') || 0, due, days: days.length ? days : [Math.max(1, due - 3), Math.max(1, due - 2), Math.max(1, due - 1)], match: $('bf-m').value.split(',').map(x => x.trim()).filter(Boolean), who: $('bf-w').value });
        const L = bills().slice(); if (edit.i >= 0) L[edit.i] = v; else L.push(v); edit = null; saveList('bills', L, 'Saved. Reminders follow the new dates.'); draw();
      };
      if ($('bf-del')) $('bf-del').onclick = () => { const L = bills().slice(); L.splice(edit.i, 1); edit = null; saveList('bills', L, 'Bill removed'); draw(); };
    }
    B.querySelectorAll('[data-gi]').forEach(b => b.onclick = () => { const i = +b.dataset.gi; edit = { kind: 'goal', i, v: Object.assign({}, goals()[i]) }; draw(); });
    if ($('mp-addg')) $('mp-addg').onclick = () => { edit = { kind: 'goal', i: -1, v: { id: 'g' + Date.now().toString(36), name: 'Emergency fund', target: 100000, by: (ymNow().slice(0, 4) * 1 + (ymNow().slice(5) > '06' ? 1 : 0)) + '-06', acct: savingsAccts().includes('Emergency Fund') ? 'Emergency Fund' : '' } }; draw(); };
    if ($('gf-ok')) {
      $('gf-x').onclick = () => { edit = null; draw(); };
      $('gf-ok').onclick = () => {
        const v = Object.assign(edit.v, { name: $('gf-n').value.trim() || 'Goal', target: +String($('gf-t').value).replace(/,/g, '') || 0, by: $('gf-b').value || addM(ymNow(), 6), acct: $('gf-a').value, saved: +String($('gf-s').value).replace(/,/g, '') || 0 });
        if (!v.target) return K().toast('Add a target amount');
        const L = goals().slice(); if (edit.i >= 0) L[edit.i] = v; else L.push(v); edit = null; saveList('goals', L, 'Goal saved'); draw();
      };
      if ($('gf-del')) $('gf-del').onclick = () => { const L = goals().slice(); L.splice(edit.i, 1); edit = null; saveList('goals', L, 'Goal removed'); draw(); };
    }
    if ($('rp-m')) $('rp-m').onchange = () => { rym = $('rp-m').value; draw(); };
    if ($('rp-pdf')) $('rp-pdf').onclick = () => savePdf(report(rym || addM(ymNow(), -1)));
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !P.hidden) close(); });
  window.KM = { open, close, isOpen: () => !P.hidden, bills, billStatus, billCatFor, cycle, goals, goalStatus, parseFuliza, applyFuliza, fzState, checkBudget, report, reportPdf };
})();
