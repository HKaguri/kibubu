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
      { id: 'rent', name: 'Rent', cat: 'Rent', amt: +p.Rent || 0, due: 5, days: [1, 2, 3, 4], match: ['RENT', 'B O B KENYA', '95840100002681'], who: 'henry' },
      { id: 'water', name: 'Water', cat: 'Water', amt: +p.Water || 0, due: 5, days: [1, 2, 3, 4], match: ['WATER'], who: 'henry' },
      { id: 'kplc', name: 'KPLC', cat: 'Electricity', amt: +p.Electricity || 0, due: 5, days: [1, 2, 3, 4], match: ['KPLC', 'KENYA POWER', '888880'], who: 'henry' },
      { id: 'wifi', name: 'Wifi', cat: 'Wifi', amt: +p.Wifi || 0, due: 10, days: [7, 8, 9], match: ['DIRECT PAY LIMITED', 'ATL1629137346', 'SAFARICOM HOME', 'ZUKU', 'FAIBA', 'WIFI', 'FIBRE'], who: 'henry' }
    ];
  }
  const bills = () => { const b = setv('bills'); return Array.isArray(b) ? b : defBills(); };
  // the cycle a payment counts for: from 15 days before the due date to 15 days after it (so early rent on the 28th counts for the 5th)
  function cycle(b, ref) {
    const r = dOf(ref || today()); let due = new Date(r.getFullYear(), r.getMonth(), b.due, 12);
    if (r - due > 15 * 864e5) due = new Date(r.getFullYear(), r.getMonth() + 1, b.due, 12);
    return { due, from: iso(new Date(due - 15 * 864e5)), to: iso(new Date(+due + 15 * 864e5)) };
  }
  function billStatus(b, ref, rows) {   // 35.5: rows = workbook history + Kibubu (the report passes them); default Kibubu entries
    const c = cycle(b, ref), pays = (rows || mains()).filter(t => t.type === 'Expenses' && t.cat === b.cat && t.d >= c.from && t.d < c.to);
    const paid = pays.reduce((a, t) => a + Math.abs(t.amt), 0), amt = +b.amt || 0, left = Math.max(0, Math.round((amt - paid) * 100) / 100);
    const daysTo = Math.round((c.due - dOf(ref || today())) / 864e5);
    return { c, paid, amt, left, done: amt > 0 ? left <= 0 : paid > 0, daysTo, pays };
  }
  /* 35.4: Rent and Water come as one bill. Rent is fixed (the Rent bill's amount); whatever is paid above what rent still needs is water.
     Part payments fill rent first. Turn it off by unticking "Paid together with Water" on the Rent bill. */
  function rentWater() {
    const L = bills(), r = L.find(b => b.id === 'rent' || /^rent$/i.test(b.cat || '')), w = L.find(b => b.id === 'water' || /^water$/i.test(b.cat || ''));
    return r && w && r.with !== '' && +r.amt > 0 ? { r, w } : null;
  }
  /* 35.8: water above KES 2,500 is unusual (it is normally about 900–1,200), so Kibubu asks before filing it all as water */
  const WATER_HIGH = 2500;
  function usualWater() {   // the Water bill amount, else the median of recent water payments, else 1,050
    const rw = rentWater(), w = rw ? +rw.w.amt : 0; if (w > 0 && w <= WATER_HIGH) return w;
    const xs = mains().filter(t => t.type === 'Expenses' && /^water$/i.test(t.cat || '')).map(t => Math.abs(+t.amt)).filter(v => v > 0 && v <= WATER_HIGH).sort((a, b) => a - b);
    return xs.length ? xs[Math.floor(xs.length / 2)] : 1050;
  }
  function splitFor(cat, amt, d) {
    const rw = rentWater(); if (!rw || !(amt > 0) || cat !== rw.r.cat) return null;
    const st = billStatus(rw.r, d), rentLeft = Math.max(0, +rw.r.amt - st.paid), rent = Math.min(amt, rentLeft), water = Math.round((amt - rent) * 100) / 100;
    if (water <= 0) return null;
    return { rentCat: rw.r.cat, waterCat: rw.w.cat, rent: Math.round(rent * 100) / 100, water, fixed: +rw.r.amt, paidBefore: st.paid, high: water > WATER_HIGH, usual: usualWater() };
  }
  /* 35.7: the landlord's bill SMS ("Your Rent Of KSHS. 14050 ...") sets this month's rent + water: rent stays fixed, the rest is water */
  function parseRentBill(text) {
    // both landlord formats: "Your Rent Of KSHS. 14050 ..." and "Rent Payable in The Month Of July Is Kshs. 14050 Which Is Due By 5th ..."
    const t = String(text || '').replace(/\s+/g, ' '); if (/confirmed/i.test(t) || !/due|pay|penalty/i.test(t)) return null;
    const m = t.match(/\brent\b[^.]{0,80}?\bKSH?S?\.?\s*([\d,]+(?:\.\d{1,2})?)/i);
    return m ? { total: +m[1].replace(/,/g, '') } : null;
  }
  function rentBillSplit(total) { const rw = rentWater(), rent = rw ? +rw.r.amt : 13000, water = Math.max(0, Math.round((total - rent) * 100) / 100); return { total, rent: Math.min(total, rent), water, high: water > WATER_HIGH, usual: usualWater() }; }
  function applyRentBill(total, extraAsRent) {
    const L = bills().map(b => Object.assign({}, b)), sp = rentBillSplit(total), w = L.find(b => b.id === 'water' || /^water$/i.test(b.cat || ''));
    if (extraAsRent && sp.high) { sp.rent = Math.round((total - sp.usual) * 100) / 100; sp.water = sp.usual; const r = L.find(b => b.id === 'rent'); if (r) r.amtThis = sp.rent; }
    if (w) w.amt = sp.water;
    K().setSetting('bills', L); K().setSetting('rentbill', { total, rent: sp.rent, water: sp.water, extraAsRent: !!(extraAsRent && sp.high), at: Date.now() });
    return sp;
  }
  function billCatFor(p) {
    const hay = ((p.party || '') + ' ' + (p.how || '') + ' ' + (p.raw || '')).toUpperCase();
    const b = bills().find(x => (x.match || []).some(m => m && hay.includes(String(m).toUpperCase())));
    return b ? b.cat : '';
  }

  /* ---------------- goals ---------------- */
  // 34.0: one goal format shared with Plan › Goals: {id, name, target, due: 'YYYY-MM', acct ('' = all savings together), by: creator, who: owner henry|essie|both}
  const allGoals = () => { const g = setv('goals'); return Array.isArray(g) ? g : []; };
  const ownerOf = g => g.who || (['henry', 'essie'].includes(g.by) ? g.by : 'both');
  const dueOf = g => g.due || (/^\d{4}-\d{2}$/.test(g.by || '') ? g.by : addM(ymNow(), 6));
  const goals = () => allGoals().filter(g => S().who === 'henry' || ownerOf(g) === 'both' || ownerOf(g) === S().who);
  function goalStatus(g) {
    // tracking: an account's balance, '*all' (all savings together; also older goals with no account), or '' = money added to this goal by hand
    const bal = K().savedBy('2000-01-01', '2999-12-31'), all = g.acct === '*all' || (!g.acct && !g.who);
    const cur = all ? Object.values(bal).reduce((a, b) => a + b, 0) : g.acct ? (bal[g.acct] || 0) : (+g.saved || 0);
    const target = +g.target || 0, ym = ymNow(), by = dueOf(g);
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
    if (window.__kbSandbox) return;   // 37.1: never alert while Developer tests run on a copy
    try {
      if (!S().who || !$('lock') || !$('lock').hidden || !window.KibubuGo) return;
      if (S().who === 'henry' && !Array.isArray(setv('bills')) && KibubuGo.Cloud.state().last) K().setSetting('bills', defBills());   // only after a sync, so a fresh phone never overwrites saved bills   // so the server can send the reminders
      if (S().who === 'henry' && Array.isArray(setv('bills')) && KibubuGo.Cloud.state().last) {   // 35.7: rent is paid to the Bank of Baroda paybill
        const ADD = { rent: ['B O B KENYA', '95840100002681'], wifi: ['DIRECT PAY LIMITED', 'ATL1629137346'], kplc: ['KPLC'] };   // 35.8: Wifi is paid through Direct Pay Limited
        let ch = false; const L = setv('bills').map(b => { const add = (ADD[b.id] || []).filter(w => !(b.match || []).some(m => String(m).toUpperCase() === w)); if (!add.length) return b; ch = true; return Object.assign({}, b, { match: (b.match || []).concat(add) }); });
        if (ch) K().setSetting('bills', L);
      }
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
        if (lvl === 80) { title = pick([c + ' is at ' + Math.round(pct * 100) + '% 👀', c + ' is running hot: ' + Math.round(pct * 100) + '%', 'Easy on the ' + c + '! ' + Math.round(pct * 100) + '% gone', c + ' check: ' + Math.round(pct * 100) + '% used ' + daysTxt, 'Slow down, ' + c + ' is at ' + Math.round(pct * 100) + '%']); body = pick(['KES ' + fmt(a) + ' of ' + fmt(p) + ' used. Easy does it.', 'KES ' + fmt(a) + ' of ' + fmt(p) + ' used. Worth a glance before the next spend.', 'KES ' + fmt(a) + ' of ' + fmt(p) + ' gone. Pace it and it will last.']); }
        else if (lvl === 100) { title = pick([c + ' just hit the wall 🧱', c + ': budget maxed out', 'That’s all for ' + c + ' this month', c + ' is tapped out 🚫', 'Full stop for ' + c]); body = 'KES ' + fmt(a) + ' of ' + fmt(p) + ' spent, ' + (left ? left + (left === 1 ? ' day' : ' days') + ' left. ' : '') + pick(['Kibubu will not stop you, but now you know.', 'Anything more comes from somewhere else.', 'From here, every shilling is extra.']); }
        else { title = pick([c + ' went over by KES ' + fmt(a - p) + ' 😬', 'Oops: ' + c + ' broke the budget', c + ' is in the red', c + ' overshot by KES ' + fmt(a - p), 'Budget leak spotted: ' + c]); body = 'KES ' + fmt(a) + ' spent against ' + fmt(p) + ', KES ' + fmt(a - p) + ' over. ' + pick(['Time to borrow from another line, or tighten up.', 'Worth deciding where the extra comes from.', 'Kibubu noticed so you do not have to.']); }
        KibubuGo.Cloud.op('alert', { akey: key, title, body, to: 'both', url: './?budget=1' }).catch(() => {});
      });
      LS.set('kibubu-al', Object.fromEntries(Object.entries(seen).filter(([k]) => k >= addM(ym, -1))));
      LS.set('kibubu-al-init', ym);
    } catch (e) {}
  }
  setInterval(() => { if (!document.hidden) { checkBudget(); writeSnap(false); } }, 20000);
  /* 34.0: the server sends goal reminders, so it needs each goal's progress (balances live in the app) */
  let snapAt = 0;
  function writeSnap(force) {
    try {
      if (!S().who || !$('lock').hidden || !window.KibubuGo || !KibubuGo.Cloud.state().last) return;
      const G = allGoals(); if (!G.length) return;
      const old = setv('goalsnap') || {}, now = Date.now(), out = {}; let changed = force;
      G.forEach(g => { const st = goalStatus(g), cur = Math.round(st.cur); out[g.id] = { cur, at: now }; if (!old[g.id] || Math.abs((old[g.id].cur || 0) - cur) >= 1 || now - (old[g.id].at || 0) > 6 * 36e5) changed = true; });
      if (changed && (force || now - snapAt > 60000)) { snapAt = now; K().setSetting('goalsnap', out); }
    } catch (e) {}
  }

  /* ---------------- 31.1: in-depth report for a day, week, month, year or all time (since the v11 workbook) ---------------- */
  let WBR = null, wbBusy = false;
  async function wbRows() {
    if (WBR || wbBusy) return WBR; wbBusy = true;
    try { const a = await (await fetch('hist.json')).json(); WBR = a.map(x => ({ d: x[0], type: x[1], cat: x[2], amt: +x[3], note: x[4] || '', by: '', wb: true })); } catch (e) { WBR = []; }
    wbBusy = false; return WBR;
  }
  const rowsAll = () => (WBR || []).concat(K().allTx().filter(t => !t.del).map(t => ({ d: t.d, type: t.type, cat: t.cat, amt: +t.amt || 0, note: t.note || '', by: t.by || '', linked: K().isLinked(t) })));
  const firstDay = () => { const r = rowsAll().map(x => x.d).filter(Boolean).sort(); return r[0] || today(); };
  const WALLET = /m-?pesa|cash|transaction/i, isPot = a => !WALLET.test(a);
  const PAL = ['#e4572e', '#29335c', '#f3a712', '#2e8b57', '#669bbc', '#a8577e', '#8c6d46', '#4c956c', '#b56576', '#9aa0a6'];
  const addD = (s, n) => { const d = dOf(s); d.setDate(d.getDate() + n); return iso(d); };
  const daysBetween = (a, b) => Math.round((dOf(b) - dOf(a)) / 864e5) + 1;
  function periodOf(kind, ref) {
    const r = dOf(ref || today());
    if (kind === 'day') { const s = iso(r); return { kind, from: s, to: s, label: r.toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) }; }
    if (kind === 'week') { const a = new Date(r); a.setDate(a.getDate() - ((a.getDay() + 6) % 7)); const b = new Date(a); b.setDate(b.getDate() + 6); return { kind, from: iso(a), to: iso(b), label: 'Week of ' + a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' – ' + b.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) }; }
    if (kind === 'month') { const ym = iso(r).slice(0, 7); return { kind, from: ym + '-01', to: ym + '-' + pad(new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate()), label: monthLabel(ym) }; }
    if (kind === 'year') { const y = r.getFullYear(); return { kind, from: y + '-01-01', to: y + '-12-31', label: 'Year ' + y }; }
    return { kind: 'all', from: firstDay(), to: today(), label: 'All time, since ' + dOf(firstDay()).toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) };
  }
  function shift(P, n) {
    if (P.kind === 'day') return periodOf('day', addD(P.from, n));
    if (P.kind === 'week') return periodOf('week', addD(P.from, 7 * n));
    if (P.kind === 'month') return periodOf('month', addM(P.from.slice(0, 7), n) + '-01');
    if (P.kind === 'year') return periodOf('year', (+P.from.slice(0, 4) + n) + '-01-01');
    return P;
  }
  function planIn(from, to) {          // budget pro-rated by day for the days in the period
    const per = {}; let d = dOf(from); const end = dOf(to);
    while (d <= end) {
      const ym = iso(d).slice(0, 7), dim = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(), pl = K().planOf(ym, 'Expenses');
      Object.keys(pl).forEach(c => per[c] = (per[c] || 0) + (+pl[c] || 0) / dim);
      d.setDate(d.getDate() + 1);
    }
    return per;
  }
  function sums(rows, from, to) {
    const R = rows.filter(x => x.d >= from && x.d <= to), o = { spent: 0, income: 0, net: 0, pots: 0, byCat: {}, inCat: {}, n: 0, rows: R };
    R.forEach(x => {
      if (x.type === 'Expenses') { o.spent += x.amt; o.byCat[x.cat] = (o.byCat[x.cat] || 0) + x.amt; o.n++; }
      else if (x.type === 'Income') { o.income += x.amt; o.inCat[x.cat] = (o.inCat[x.cat] || 0) + x.amt; }
      else if (x.type === 'Savings') { o.net += x.amt; if (isPot(x.cat)) o.pots += x.amt; }
    });
    return o;
  }
  function analyse(P) {
    const rows = rowsAll(), A = sums(rows, P.from, P.to), endKnown = P.to < today() ? P.to : today();
    const st0 = P.from < firstDay() ? firstDay() : P.from, elapsed = st0 > today() || st0 > P.to ? 0 : daysBetween(st0, endKnown), total = st0 > P.to ? 1 : daysBetween(st0, P.to);   // days count from the first tracked day
    const Pv = P.kind === 'all' ? null : shift(P, -1), B = Pv ? sums(rows, Pv.from, Pv.to) : null;
    const pFrom = P.from < firstDay() ? firstDay() : P.from;   // no budget for days before tracking began
    const plan = pFrom <= P.to ? planIn(pFrom, P.to) : {}, planTot = Object.values(plan).reduce((a, v) => a + v, 0);
    const planSoFar = elapsed && pFrom <= endKnown ? Object.values(planIn(pFrom, endKnown)).reduce((a, v) => a + v, 0) : 0;
    const cats = Object.entries(A.byCat).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]);
    const lines = Object.keys(Object.assign({}, plan, A.byCat)).map(c => ({ c, plan: plan[c] || 0, act: A.byCat[c] || 0 })).filter(x => x.plan > 0 || x.act > 0).sort((a, b) => b.act - a.act);
    const over = lines.filter(x => x.plan > 0 && x.act > x.plan + .5).sort((a, b) => (b.act - b.plan) - (a.act - a.plan));
    const movers = B ? Object.keys(Object.assign({}, A.byCat, B.byCat)).map(c => ({ c, d: (A.byCat[c] || 0) - (B.byCat[c] || 0), now: A.byCat[c] || 0, before: B.byCat[c] || 0 })).filter(x => Math.abs(x.d) >= 1).sort((a, b) => Math.abs(b.d) - Math.abs(a.d)).slice(0, 5) : [];
    const big = A.rows.filter(x => x.type === 'Expenses').sort((a, b) => b.amt - a.amt).slice(0, 5);
    const dow = [0, 0, 0, 0, 0, 0, 0]; A.rows.forEach(x => { if (x.type === 'Expenses') dow[(dOf(x.d).getDay() + 6) % 7] += x.amt; });
    const who = {}; A.rows.forEach(x => { if (x.type === 'Expenses' && !x.linked) { const w = x.wb ? 'Workbook' : name(x.by) || 'Other'; who[w] = (who[w] || 0) + x.amt; } });
    // trend buckets
    let trend = [];
    if (P.kind === 'week' || P.kind === 'month') { for (let d = P.from; d <= P.to; d = addD(d, 1)) { const s = sums(rows, d, d); trend.push({ k: d, label: P.kind === 'week' ? dOf(d).toLocaleDateString('en-GB', { weekday: 'short' }) : String(+d.slice(8)), spent: s.spent, income: s.income }); } }
    else if (P.kind === 'year' || P.kind === 'all') { for (let m = P.from.slice(0, 7); m <= P.to.slice(0, 7); m = addM(m, 1)) { const last = m + '-' + pad(new Date(+m.slice(0, 4), +m.slice(5), 0).getDate()), s = sums(rows, m + '-01', last); trend.push({ k: m, label: new Date(m + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'short' }) + (P.kind === 'all' ? ' ' + m.slice(2, 4) : ''), spent: s.spent, income: s.income, net: s.income - s.spent, plan: Object.values(planIn(m + '-01', last)).reduce((a, v) => a + v, 0) }); } }
    const daysWithSpend = new Set(A.rows.filter(x => x.type === 'Expenses').map(x => x.d)).size;
    const avg = elapsed ? A.spent / elapsed : 0, proj = P.kind === 'month' && P.to >= today() && P.from <= today() ? avg * total : null;
    // insights in plain words
    const ins = [], pctTxt = (a, b) => Math.round(Math.abs(a - b) / b * 100) + '%';
    if (B && B.spent) ins.push(A.spent <= B.spent ? 'You spent ' + pctTxt(A.spent, B.spent) + ' less than the ' + (P.kind === 'day' ? 'day before' : 'previous ' + P.kind) + ' (' + kes(B.spent) + ').' : 'You spent ' + pctTxt(A.spent, B.spent) + ' more than the ' + (P.kind === 'day' ? 'day before' : 'previous ' + P.kind) + ' (' + kes(B.spent) + ').');
    if (planSoFar > 0 && P.kind !== 'day') ins.push(A.spent <= planSoFar ? 'On pace: ' + kes(A.spent) + ' spent against ' + kes(planSoFar) + ' budgeted for the days so far.' : 'Ahead of budget: ' + kes(A.spent - planSoFar) + ' more than the budget allows for the days so far.');
    if (proj) ins.push('At this rate the month ends near ' + kes(proj) + (planTot ? ' (budget ' + kes(planTot) + ')' : '') + '.');
    if (cats.length) ins.push(cats[0][0] + ' took the biggest share: ' + Math.round(cats[0][1] / (A.spent || 1) * 100) + '% of spending.');
    if (movers.length) { const up = movers.find(m => m.d > 0), dn = movers.find(m => m.d < 0); if (up) ins.push('Biggest rise: ' + up.c + ', up ' + kes(up.d) + '.'); if (dn) ins.push('Biggest drop: ' + dn.c + ', down ' + kes(-dn.d) + '.'); }
    if (over.length) ins.push(over.length + (over.length === 1 ? ' budget line is' : ' budget lines are') + ' over: ' + over.slice(0, 3).map(x => x.c).join(', ') + '.');
    if (A.income > 0) ins.push('You kept ' + Math.round((A.income - A.spent) / A.income * 100) + '% of income after spending' + (A.pots > 0 ? ', and moved ' + kes(A.pots) + ' into savings pots.' : '.'));
    if (P.kind !== 'day' && elapsed > 1) ins.push('Spending on ' + daysWithSpend + ' of ' + elapsed + ' days; ' + (elapsed - daysWithSpend) + ' no-spend ' + (elapsed - daysWithSpend === 1 ? 'day' : 'days') + '.');
    const bdi = dow.indexOf(Math.max(...dow)); if (P.kind !== 'day' && Math.max(...dow) > 0) ins.push(['Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays', 'Sundays'][bdi] + ' are the heaviest spending day.');
    if (trend.length > 2 && (P.kind === 'year' || P.kind === 'all')) { const t2 = trend.filter(t => t.spent > 0); if (t2.length > 1) { const hi = t2.reduce((a, b) => b.spent > a.spent ? b : a), lo = t2.reduce((a, b) => b.spent < a.spent ? b : a); ins.push('Highest month: ' + hi.label + ' (' + kes(hi.spent) + '). Lowest: ' + lo.label + ' (' + kes(lo.spent) + ').'); } }
    // ---- deeper look ----
    const ex = A.rows.filter(x => x.type === 'Expenses' && x.amt > 0), billCats = new Set(bills().map(b => b.cat).concat(['Rent', 'Water', 'Electricity', 'Wifi', 'Gas']));
    const WANT = /treat|eating out|gift|shoe|cloth|textile|groom|beauty|hair|misc|okoa|entertain|outing/i;
    const fixed = ex.filter(x => billCats.has(x.cat)).reduce((a, x) => a + x.amt, 0), wants = ex.filter(x => !billCats.has(x.cat) && WANT.test(x.cat)).reduce((a, x) => a + x.amt, 0);
    const needs = A.spent - fixed - wants, top3 = cats.slice(0, 3).reduce((a, c) => a + c[1], 0);
    const amts = ex.map(x => x.amt).sort((a, b) => a - b), median = amts.length ? (amts.length % 2 ? amts[(amts.length - 1) / 2] : (amts[amts.length / 2 - 1] + amts[amts.length / 2]) / 2) : 0;
    const bands = [['Under 200', 0, 200], ['200 – 1,000', 200, 1000], ['1,000 – 5,000', 1000, 5000], ['Over 5,000', 5000, Infinity]].map(([l, a, b]) => { const r = ex.filter(x => x.amt >= a && x.amt < b); return { l, n: r.length, v: r.reduce((s, x) => s + x.amt, 0) }; });
    const cnt = {}; ex.forEach(x => cnt[x.cat] = (cnt[x.cat] || 0) + 1); const often = Object.entries(cnt).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const small = bands[0].n + bands[1].n, smallV = bands[0].v + bands[1].v;
    let months = null;
    if (P.kind === 'year' || P.kind === 'all') {
      const live = trend.filter(t => t.spent > 0 || t.income > 0), n = live.length || 1;
      const sd = (() => { const m = live.reduce((a, t) => a + t.spent, 0) / n; return Math.sqrt(live.reduce((a, t) => a + (t.spent - m) ** 2, 0) / n); })();
      months = { n: live.length, avgSpent: live.reduce((a, t) => a + t.spent, 0) / n, avgIncome: live.reduce((a, t) => a + t.income, 0) / n, avgKept: live.reduce((a, t) => a + (t.income - t.spent), 0) / n,
        overBudget: live.filter(t => t.plan > 0 && t.spent > t.plan).length, steady: live.length > 1 ? Math.round(sd / (live.reduce((a, t) => a + t.spent, 0) / n || 1) * 100) : null,
        surplus: live.filter(t => t.income > t.spent).length };
    }
    const deep = { fixed, wants, needs, top3, median, bands, often, small, smallV, months, savRate: A.income > 0 ? A.pots / A.income * 100 : null };
    if (A.spent > 0 && wants > 0) ins.push('Wants (treats, eating out, gifts, clothes, grooming and misc.) were ' + Math.round(wants / A.spent * 100) + '% of spending.');
    if (small > 5 && A.spent > 0) ins.push(small + ' small spends under KES 1,000 added up to ' + kes(smallV) + ' (' + Math.round(smallV / A.spent * 100) + '% of spending). Small leaks add up.');
    if (months && months.steady !== null) ins.push('Monthly spending ' + (months.steady < 20 ? 'is steady' : months.steady < 45 ? 'swings a little' : 'swings a lot') + ' (about ' + months.steady + '% up or down from the average month).');
    const fees = P.kind === 'month' ? ['henry', 'essie'].reduce((a, w) => a + (fzState(w).fees[P.from.slice(0, 7)] || 0), 0) : 0;
    const nowIn = today() >= P.from && today() <= P.to;   // 35.4: this month shows the bill you are paying now (a payment on the 24th counts for the next due date)
    const exRows = rows.filter(x => x.type === 'Expenses');
    const bl = P.kind === 'month' ? bills().map(b => { const s = billStatus(b, nowIn ? today() : P.from.slice(0, 7) + '-' + pad(Math.min(b.due, 28)), exRows);
      // 35.5: nothing at all was logged around the due date (a gap in tracking): say "no record", not "not paid"
      if (!s.done && !s.paid && s.c.due <= dOf(today())) { const a = iso(new Date(+s.c.due - 7 * 864e5)), z = iso(new Date(+s.c.due + 7 * 864e5)); s.norec = !rows.some(x => x.d >= a && x.d <= z); }
      return [b, s]; }) : [];
    const logged = rows.filter(x => x.d >= P.from && x.d <= P.to).length;
    // ---- 31.2: score, watch list, forecast, running totals ----
    const isNow = P.from <= today() && P.to >= today(), frac = total ? elapsed / total : 1;
    const ratio = planSoFar > 0 ? A.spent / planSoFar : null, keptRate = A.income > 0 ? (A.income - A.spent) / A.income : null, potRate = A.income > 0 ? A.pots / A.income : null;
    const sBud = ratio === null ? 25 : ratio <= .9 ? 40 : ratio <= 1 ? 34 : ratio <= 1.1 ? 24 : ratio <= 1.3 ? 14 : 5;
    const sKept = keptRate === null ? 15 : keptRate >= .3 ? 30 : keptRate >= .2 ? 25 : keptRate >= .1 ? 18 : keptRate >= 0 ? 10 : 0;
    const sPot = potRate === null ? 7 : potRate >= .1 ? 15 : potRate >= .05 ? 10 : potRate > 0 ? 6 : 0;
    const sOver = Math.max(0, 15 - 3 * over.length), score = Math.round(sBud + sKept + sPot + sOver);
    const grade = score >= 80 ? 'Excellent' : score >= 65 ? 'Good' : score >= 50 ? 'Fair' : 'Needs attention';
    const scoreWhy = [ratio === null ? null : ratio <= 1 ? 'within budget' : Math.round((ratio - 1) * 100) + '% over budget pace', keptRate === null ? null : Math.round(keptRate * 100) + '% of income kept', potRate === null ? null : Math.round(potRate * 100) + '% saved to pots', over.length ? over.length + ' lines over' : 'no lines over'].filter(Boolean);
    const watch = isNow && P.kind !== 'day' && frac > 0 && frac < 1 ? lines.filter(x => x.plan > 0 && !billCats.has(x.c) && x.act > 0).map(x => ({ c: x.c, proj: x.act / frac, plan: x.plan, act: x.act })).filter(x => x.proj > x.plan * 1.05 && x.act <= x.plan * 1.5).sort((a, b) => (b.proj - b.plan) - (a.proj - a.plan)).slice(0, 4) : [];
    const forecast = isNow && P.kind !== 'day' && P.kind !== 'all' && frac > 0 && frac < 1 ? A.spent / frac : null;
    let run = 0; const cum = (P.kind === 'week' || P.kind === 'month') ? trend.map((t, i) => ({ label: t.label, k: t.k, v: t.k <= today() ? (run += t.spent) : null, pace: planTot * (i + 1) / trend.length })) : [];
    return { logged, score, grade, scoreWhy, watch, forecast, cum, isNow, deep, P, Pv, A, B, plan, planTot, planSoFar, cats, lines, over, movers, big, dow, who, trend, elapsed, total, avg, proj, ins, fees, bl, goals: goals().map(g => [g, goalStatus(g)]) };
  }
  // ---- 31.2: report visuals (screen) ----
  const kf = n => { const a = Math.abs(n); return (n < 0 ? '−' : '') + (a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e3 ? (a / 1e3).toFixed(a >= 1e4 ? 0 : 1) + 'k' : Math.round(a)); };
  const C = { spend: '#ff5a36', income: '#1fb37a', budget: '#8a93a6', pots: '#6c8cff', ink: '#0f1420' };
  function ring(pct, size, stroke, col, label, sub) {
    const r = (size - stroke) / 2, c = 2 * Math.PI * r, p = Math.max(0, Math.min(1, pct));
    return '<svg viewBox="0 0 ' + size + ' ' + size + '" width="' + size + '" height="' + size + '" class="rpring"><circle cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="rgba(255,255,255,.14)" stroke-width="' + stroke + '"/>'
      + '<circle class="rpsweep" style="--c:' + c.toFixed(1) + ';--p:' + (c * p).toFixed(1) + '" cx="' + size / 2 + '" cy="' + size / 2 + '" r="' + r + '" fill="none" stroke="' + col + '" stroke-width="' + stroke + '" stroke-linecap="round" stroke-dasharray="' + (c * p).toFixed(1) + ' ' + c.toFixed(1) + '" transform="rotate(-90 ' + size / 2 + ' ' + size / 2 + ')"/>'
      + '<text x="50%" y="48%" text-anchor="middle" class="rpringv">' + label + '</text><text x="50%" y="66%" text-anchor="middle" class="rprings">' + sub + '</text></svg>';
  }
  function lineChart(series, labels, opt) {   // series: [{vals:[n|null], col, fill, dash, name}]
    const W = 340, H = 170, L = 34, R = 8, T = 10, Bm = 22, all = series.flatMap(s => s.vals.filter(v => v !== null && v !== undefined));
    const max = Math.max(1, ...all) * 1.08, n = labels.length, x = i => L + (n === 1 ? (W - L - R) / 2 : i * (W - L - R) / (n - 1)), y = v => T + (H - T - Bm) * (1 - v / max);
    let g = '';
    [0, .5, 1].forEach(f => { const v = max / 1.08 * f, yy = y(v); g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + yy.toFixed(1) + '" y2="' + yy.toFixed(1) + '" class="rpgrid"/><text x="' + (L - 6) + '" y="' + (yy + 3).toFixed(1) + '" text-anchor="end" class="rpax">' + kf(v) + '</text>'; });
    const step = Math.ceil(n / 7); labels.forEach((l, i) => { if (i % step === 0 || i === n - 1) g += '<text x="' + x(i).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" class="rpax">' + esc(l) + '</text>'; });
    let defs = '', paths = '';
    series.forEach((s, si) => {
      const pts = s.vals.map((v, i) => v === null || v === undefined ? null : [x(i), y(v)]).filter(Boolean); if (!pts.length) return;
      const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
      if (s.fill) { defs += '<linearGradient id="rpg' + si + '" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="' + s.col + '" stop-opacity=".35"/><stop offset="1" stop-color="' + s.col + '" stop-opacity="0"/></linearGradient>'; paths += '<path d="' + d + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + y(0).toFixed(1) + ' L' + pts[0][0].toFixed(1) + ' ' + y(0).toFixed(1) + ' Z" fill="url(#rpg' + si + ')" class="rpareaf"/>'; }
      paths += '<path pathLength="1" class="' + (s.dash ? 'rpdash' : 'rpdraw') + '" d="' + d + '" fill="none" stroke="' + s.col + '" stroke-width="' + (s.dash ? 1.6 : 2.6) + '" stroke-linejoin="round" stroke-linecap="round"' + (s.dash ? ' stroke-dasharray="5 4"' : '') + '/>';
      if (!s.dash) { const lp = pts[pts.length - 1]; paths += '<circle cx="' + lp[0].toFixed(1) + '" cy="' + lp[1].toFixed(1) + '" r="4" fill="' + s.col + '" stroke="var(--card)" stroke-width="2"/>'; }
    });
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" class="rpchart"><defs>' + defs + '</defs>' + g + paths + '</svg><div class="rpkey">' + series.map(s => '<span><i style="background:' + s.col + (s.dash ? ';height:2px;border-radius:0' : '') + '"></i>' + esc(s.name) + '</span>').join('') + '</div>';
  }
  function donut2(cats, total) {
    const top = cats.slice(0, 6), rest = cats.slice(6).reduce((a, x) => a + x[1], 0), parts = top.concat(rest > 0 ? [['Other', rest]] : []);
    let a0 = -Math.PI / 2, svg = ''; const R = 74, w = 22, cx = 84, cy = 84;
    parts.forEach(([c, v], i) => {
      const frac = v / (total || 1), a1 = a0 + frac * Math.PI * 2 - (parts.length > 1 ? .025 : 0), big = a1 - a0 > Math.PI ? 1 : 0;
      const p = ang => (cx + R * Math.cos(ang)).toFixed(2) + ' ' + (cy + R * Math.sin(ang)).toFixed(2);
      svg += parts.length === 1 ? '<circle cx="' + cx + '" cy="' + cy + '" r="' + R + '" fill="none" stroke="' + PAL[0] + '" stroke-width="' + w + '"/>' : '<path d="M' + p(a0) + 'A' + R + ' ' + R + ' 0 ' + big + ' 1 ' + p(a1) + '" fill="none" stroke="' + (c === 'Other' ? PAL[9] : PAL[i]) + '" stroke-width="' + w + '" stroke-linecap="butt" pathLength="1" class="rpseg" style="animation-delay:' + (i * 90) + 'ms"/>';
      a0 = a0 + frac * Math.PI * 2;
    });
    const lead = parts[0];
    return '<div class="rpdonut"><svg viewBox="0 0 168 168" width="150" height="150">' + svg + '<text x="84" y="80" text-anchor="middle" class="rpdv">' + Math.round(lead[1] / (total || 1) * 100) + '%</text><text x="84" y="98" text-anchor="middle" class="rpds">' + esc(String(lead[0]).slice(0, 16)) + '</text></svg>'
      + '<div class="rplist">' + parts.map(([c, v], i) => '<div><i style="background:' + (c === 'Other' ? PAL[9] : PAL[i]) + '"></i><span>' + esc(c) + '</span><b>' + kf(v) + '</b><em>' + Math.round(v / (total || 1) * 100) + '%</em></div>').join('') + '</div></div>';
  }
  function bullets(lines) {
    return lines.map(x => {
      const pct = x.plan ? x.act / x.plan : 0, col = pct > 1.001 ? '#e5484d' : pct >= .8 ? '#f5a524' : '#1fb37a', w = Math.min(100, pct * 100 / 1.25);
      return '<div class="rpbul"><div class="rpbt"><span>' + esc(x.c) + '</span><b style="color:' + col + '">' + Math.round(pct * 100) + '%</b></div><div class="rpbtrack"><i class="rpgrow" style="width:' + w.toFixed(1) + '%;background:' + col + '"></i><u style="left:' + (100 / 1.25).toFixed(1) + '%"></u></div><small>' + kes(x.act) + ' of ' + kes(x.plan) + '</small></div>';
    }).join('');
  }
  function heat(dow) {
    const mx = Math.max(1, ...dow);
    return '<div class="rpheat">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((l, i) => '<div><i class="rppop" style="animation-delay:' + (i * 45) + 'ms;background:rgba(255,90,54,' + (0.08 + .92 * dow[i] / mx).toFixed(2) + ')"></i><span>' + l + '</span><small>' + kf(dow[i]) + '</small></div>').join('') + '</div>';
  }
  function analysisHtml(X) {
    const { A, B, D = X.deep } = X, ch = B && B.spent ? Math.round((A.spent - B.spent) / B.spent * 100) : null, used = X.planTot ? A.spent / X.planTot : 0;
    const scCol = X.score >= 80 ? '#1fb37a' : X.score >= 65 ? '#6c8cff' : X.score >= 50 ? '#f5a524' : '#e5484d';
    let h = '<div class="rphero"><div class="rph1"><div><small>Spent</small><div class="rpbig" data-v="' + Math.round(A.spent) + '">' + kes(A.spent) + '</div>'
      + (ch !== null ? '<span class="rpchip ' + (ch > 0 ? 'up' : 'down') + '">' + (ch > 0 ? '▲ ' : '▼ ') + Math.abs(ch) + '% vs ' + esc(X.P.kind === 'day' ? 'day before' : 'last ' + X.P.kind) + '</span>' : '')
      + (X.forecast ? '<p class="rpfc">Heading for ' + kes(X.forecast) + ' by the end of the ' + X.P.kind + '</p>' : '') + '</div>'
      + (X.planTot ? ring(used, 108, 11, used > 1 ? '#ff6b6b' : used > .85 ? '#ffc04d' : '#3ee0a1', Math.round(used * 100) + '%', 'of budget') : '') + '</div>'
      + '<div class="rpkpis"><div><small>Income</small><b>' + kf(A.income) + '</b></div><div><small>Kept</small><b class="' + (A.income - A.spent < 0 ? 'neg' : '') + '">' + kf(A.income - A.spent) + '</b></div><div><small>Saved</small><b>' + kf(A.pots) + '</b></div>' + (X.P.kind !== 'day' ? '<div><small>Per day</small><b>' + kf(X.avg) + '</b></div>' : '') + '</div></div>';
    h += '<div class="rpcard rpscore"><svg viewBox="0 0 64 64" width="64" height="64"><circle cx="32" cy="32" r="27" fill="none" stroke="var(--line)" stroke-width="7"/><circle class="rpsweep" style="--c:169.6;--p:' + (169.6 * X.score / 100).toFixed(1) + '" cx="32" cy="32" r="27" fill="none" stroke="' + scCol + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + (169.6 * X.score / 100).toFixed(1) + ' 169.6" transform="rotate(-90 32 32)"/><text x="32" y="38" text-anchor="middle" class="rpscv">' + X.score + '</text></svg><div><small>Kibubu score</small><b style="color:' + scCol + '">' + X.grade + '</b><p>' + esc(X.scoreWhy.join(' · ')) + '</p></div></div>';
    if (X.ins.length) h += '<div class="rpcard"><h5>Highlights</h5>' + X.ins.slice(0, 4).map((s, i) => '<p class="rpins"><i>' + (i + 1) + '</i>' + esc(s) + '</p>').join('') + '</div>';
    if (X.watch.length) h += '<div class="rpcard rpwatch"><h5>Watch list</h5>' + X.watch.map(w => '<div class="rprow"><span>' + esc(w.c) + '</span><b>on track for ' + kes(w.proj) + '</b></div><small class="rpmute">budget ' + kes(w.plan) + ' · ' + kes(w.act) + ' so far</small>').join('') + '</div>';
    if (X.cum.length > 1) h += '<div class="rpcard"><h5>Spending vs budget pace</h5>' + lineChart([{ name: 'Budget pace', col: C.budget, dash: true, vals: X.cum.map(c => c.pace) }, { name: 'Spent so far', col: C.spend, fill: true, vals: X.cum.map(c => c.v) }], X.cum.map(c => c.label)) + '</div>';
    else if (X.trend.length > 1) h += '<div class="rpcard"><h5>Income and spending by month</h5>' + lineChart([{ name: 'Income', col: C.income, fill: true, vals: X.trend.map(t => t.income) }, { name: 'Spending', col: C.spend, fill: true, vals: X.trend.map(t => t.spent) }, { name: 'Budget', col: C.budget, dash: true, vals: X.trend.map(t => t.plan || null) }], X.trend.map(t => t.label)) + '</div>';
    if (X.cats.length) h += '<div class="rpcard"><h5>Where it went</h5>' + donut2(X.cats, A.spent) + '</div>';
    const L = X.lines.filter(x => x.plan > 0 && x.act > 0).sort((a, b) => b.act / b.plan - a.act / a.plan).slice(0, 8);
    if (L.length) h += '<div class="rpcard"><h5>Budget lines</h5>' + bullets(L) + '<p class="rpmute rpnote">Bar shows spend against budget; the tick is 100%.</p></div>';
    if (A.spent > 0) {
      const sp = [['Fixed bills', D.fixed, '#6c8cff'], ['Needs', D.needs, '#1fb37a'], ['Wants', D.wants, '#ff5a36']];
      h += '<div class="rpcard"><h5>Spending habits</h5><div class="rpsplit">' + sp.filter(p => p[1] > 0).map(p => '<i style="flex:' + p[1] + ';background:' + p[2] + '"></i>').join('') + '</div><div class="rpsplitk">' + sp.map(p => '<div><i style="background:' + p[2] + '"></i><span>' + p[0] + '</span><b>' + Math.round(p[1] / A.spent * 100) + '%</b></div>').join('') + '</div>'
        + (X.P.kind !== 'day' && X.dow.some(v => v > 0) ? '<p class="rpsub">By weekday</p>' + heat(X.dow) : '')
        + '<div class="rpstats"><div><small>Typical spend</small><b>' + kf(D.median) + '</b></div><div><small>Top 3 lines</small><b>' + Math.round(D.top3 / A.spent * 100) + '%</b></div><div><small>Under 1k</small><b>' + Math.round(D.smallV / A.spent * 100) + '%</b></div>' + (D.savRate !== null ? '<div><small>Savings rate</small><b>' + Math.round(D.savRate) + '%</b></div>' : '') + '</div></div>';
    }
    if (D.months) h += '<div class="rpcard"><h5>The average month</h5><div class="rpstats"><div><small>Income</small><b>' + kf(D.months.avgIncome) + '</b></div><div><small>Spending</small><b>' + kf(D.months.avgSpent) + '</b></div><div><small>Kept</small><b class="' + (D.months.avgKept < 0 ? 'neg' : '') + '">' + kf(D.months.avgKept) + '</b></div></div><div class="rprow"><span>Months with money left over</span><b>' + D.months.surplus + ' of ' + D.months.n + '</b></div><div class="rprow"><span>Months over budget</span><b>' + D.months.overBudget + ' of ' + D.months.n + '</b></div>' + (D.months.steady !== null ? '<div class="rprow"><span>Month-to-month swing</span><b>±' + D.months.steady + '%</b></div>' : '') + '</div>';
    if (X.movers.length) h += '<div class="rpcard"><h5>Biggest changes</h5>' + X.movers.slice(0, 4).map(m => '<div class="rprow"><span>' + esc(m.c) + '</span><b class="' + (m.d > 0 ? 'neg' : 'pos') + '">' + (m.d > 0 ? '+' : '−') + kf(Math.abs(m.d)) + '</b></div>').join('') + '</div>';
    if (X.P.kind === 'day' && X.big.length) h += '<div class="rpcard"><h5>Today\'s spends</h5>' + X.big.map(x => '<div class="rprow"><span>' + esc(x.cat) + (x.note ? ' <small class="rpmute">' + esc(String(x.note).slice(0, 28)) + '</small>' : '') + '</span><b>' + kf(x.amt) + '</b></div>').join('') + '</div>';
    if (X.bl.length) h += '<div class="rpcard"><h5>Bills</h5>' + X.bl.map(([b, s]) => { const pc = s.amt ? Math.min(100, s.paid / s.amt * 100) : (s.paid ? 100 : 0), dl = s.c.due.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), col = s.done ? 'var(--pos,#1a7f4b)' : s.paid ? '#f0a21a' : 'var(--neg,#c2362b)';
        if (s.norec) return '<div class="rpbill"><div class="rprow"><span>' + esc(b.name) + '<small> · due ' + dl + '</small></span><b style="color:var(--mute)">No record</b></div><div class="rpbsub">Nothing was logged around ' + dl + '. If you paid it, <button class="rplink" data-recbill="' + esc(b.id) + '" data-due="' + iso(s.c.due) + '" data-amt="' + (s.left || s.amt) + '">record the payment</button>.</div></div>';
        return '<div class="rpbill"><div class="rprow"><span>' + esc(b.name) + '<small> · due ' + dl + '</small></span><b style="color:' + col + '">' + (s.done ? '✓ Paid ' + kf(s.paid) : s.paid ? 'Part paid' : 'Not paid') + '</b></div>'
          + '<div class="rpbtrack"><i class="rpgrow" style="width:' + pc.toFixed(1) + '%;background:' + col + '"></i></div><div class="rpbsub">' + (s.done ? kf(s.paid) + ' of ' + kf(s.amt) + ' · all done' : s.paid ? kf(s.paid) + ' paid · <b>' + kf(s.left) + ' left</b> of ' + kf(s.amt) : kf(s.amt) + ' to pay') + '</div></div>'; }).join('') + '</div>';
    if (X.goals.length && X.P.kind !== 'day' && X.P.kind !== 'week') h += '<div class="rpcard"><h5>Goals</h5>' + X.goals.map(([g, s]) => '<div class="rprow"><span>' + esc(g.name) + '</span><b>' + Math.round(s.pct) + '%</b></div><div class="rpbtrack"><i style="width:' + s.pct + '%;background:' + C.pots + '"></i></div>').join('') + '</div>';
    if (X.fees) h += '<div class="rpcard"><div class="rprow"><span>Fuliza fees this month</span><b class="neg">' + kes(X.fees) + '</b></div></div>';
    return h;
  }
  // ---- 31.2: report PDF, same look ----
  function analysisPdf(X) {
    const lat = s => String(s).replace(/[–—]/g, '-').replace(/▲/g, '+').replace(/▼/g, '-').replace(/−/g, '-').replace(/[±]/g, '+/-').replace(/✓/g, '').replace(/[^\x20-\x7e]/g, '');
    const pe = s => lat(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const rgb = h => [1, 3, 5].map(i => (parseInt(h.slice(i, i + 2), 16) / 255).toFixed(3)).join(' ');
    const pages = [[]]; let y = 842; const ops = () => pages[pages.length - 1];
    const need = h => { if (y - h < 56) { pages.push([]); y = 800; } };
    const text = (x, yy, s, size, bold, col, right) => { const t = pe(s); const w = right ? lat(s).length * size * (bold ? .56 : .52) : 0; ops().push(rgb(col || '#1a1f2b') + ' rg BT /' + (bold ? 'F2' : 'F1') + ' ' + size + ' Tf ' + (x - w).toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + t + ') Tj ET'); };
    const rect = (x, yy, w, h, col) => ops().push(rgb(col) + ' rg ' + x.toFixed(1) + ' ' + yy.toFixed(1) + ' ' + Math.max(0, w).toFixed(1) + ' ' + Math.max(0, h).toFixed(1) + ' re f');
    const arc = (cx, cy, r, a0, a1, wdt, col) => { const st = Math.max(2, Math.ceil(Math.abs(a1 - a0) / .06)); let p = ''; for (let k = 0; k <= st; k++) { const a = a0 + (a1 - a0) * k / st; p += (cx + r * Math.cos(a)).toFixed(1) + ' ' + (cy + r * Math.sin(a)).toFixed(1) + (k ? ' l ' : ' m '); } ops().push(rgb(col) + ' RG ' + wdt + ' w 0 J ' + p + 'S'); };
    const poly = (pts, col, wdt, dash) => { if (pts.length < 2) return; ops().push(rgb(col) + ' RG ' + wdt + ' w ' + (dash ? '[4 3] 0 d ' : '[] 0 d ') + pts.map((p, i) => p[0].toFixed(1) + ' ' + p[1].toFixed(1) + (i ? ' l' : ' m')).join(' ') + ' S [] 0 d'); };
    const card = (h, title) => { need(h + 14); y -= 10; rect(40, y - h, 515, h, '#f4f5f8'); if (title) text(56, y - 22, title.toUpperCase(), 9, true, '#7a8194'); return y - (title ? 40 : 16); };
    const { A, B, deep: D } = X, used = X.planTot ? A.spent / X.planTot : 0, ch = B && B.spent ? Math.round((A.spent - B.spent) / B.spent * 100) : null;
    // hero band
    rect(0, 842 - 190, 595, 190, '#10151f'); rect(0, 842 - 190, 595, 4, '#ff5a36');
    text(40, 800, 'KIBUBU REPORT', 10, true, '#ff8a6b'); text(40, 780, X.P.label, 15, true, '#ffffff');
    text(40, 742, 'Spent', 10, false, '#aab2c5'); text(40, 712, kes(A.spent), 30, true, '#ffffff');
    if (ch !== null) text(40, 692, (ch > 0 ? '+' : '-') + Math.abs(ch) + '% vs ' + (X.P.kind === 'day' ? 'day before' : 'last ' + X.P.kind), 10, true, ch > 0 ? '#ff8a6b' : '#3ee0a1');
    if (X.planTot) { arc(500, 730, 38, 0, Math.PI * 2, 9, '#2a3140'); arc(500, 730, 38, Math.PI / 2, Math.PI / 2 - Math.min(1, used) * Math.PI * 2, 9, used > 1 ? '#ff6b6b' : used > .85 ? '#ffc04d' : '#3ee0a1'); text(500 + 14, 728, Math.round(used * 100) + '%', 14, true, '#ffffff', true); text(483, 713, 'of budget', 7, false, '#aab2c5'); }
    const kp = [['Income', kf(A.income)], ['Kept', kf(A.income - A.spent)], ['Saved', kf(A.pots)], ['Per day', X.P.kind === 'day' ? '-' : kf(X.avg)]];
    kp.forEach(([l, v], i) => { const x = 40 + i * 130; text(x, 680, l, 9, false, '#aab2c5'); text(x, 664, v, 14, true, '#ffffff'); });
    y = 842 - 196;
    // score + highlights
    let yy = card(118, 'Kibubu score');
    const scCol = X.score >= 80 ? '#1fb37a' : X.score >= 65 ? '#6c8cff' : X.score >= 50 ? '#f5a524' : '#e5484d';
    arc(90, yy - 30, 26, 0, Math.PI * 2, 7, '#dfe2ea'); arc(90, yy - 30, 26, Math.PI / 2, Math.PI / 2 - X.score / 100 * Math.PI * 2, 7, scCol); text(101, yy - 35, String(X.score), 15, true, '#1a1f2b', true);
    text(135, yy - 22, X.grade, 15, true, scCol); text(135, yy - 40, X.scoreWhy.join('  -  '), 9.5, false, '#555b6b');
    if (X.forecast) text(135, yy - 56, 'Heading for ' + kes(X.forecast) + ' by the end of the ' + X.P.kind, 9.5, true, '#1a1f2b');
    y -= 118;
    if (X.ins.length) { const ins = X.ins.slice(0, 4); yy = card(34 + ins.length * 18, 'Highlights'); ins.forEach((s, i) => { rect(56, yy - 2 - i * 18, 4, 4, '#ff5a36'); text(68, yy - 5 - i * 18, s.slice(0, 98), 9.5); }); y -= 34 + ins.length * 18; }
    if (X.watch.length) { yy = card(34 + X.watch.length * 16, 'Watch list'); X.watch.forEach((w, i) => { text(56, yy - 4 - i * 16, w.c, 10); text(540, yy - 4 - i * 16, 'on track for ' + kes(w.proj) + ' (budget ' + kes(w.plan) + ')', 10, true, '#e5484d', true); }); y -= 34 + X.watch.length * 16; }
    // trend chart
    const lineSeries = X.cum.length > 1 ? { title: 'Spending vs budget pace', labels: X.cum.map(c => c.label), s: [{ v: X.cum.map(c => c.pace), col: '#8a93a6', dash: true }, { v: X.cum.map(c => c.v), col: '#ff5a36' }] }
      : X.trend.length > 1 ? { title: 'Income (green) and spending (orange) by month', labels: X.trend.map(t => t.label), s: [{ v: X.trend.map(t => t.income), col: '#1fb37a' }, { v: X.trend.map(t => t.spent), col: '#ff5a36' }, { v: X.trend.map(t => t.plan || null), col: '#8a93a6', dash: true }] } : null;
    if (lineSeries) {
      yy = card(190, lineSeries.title); const x0 = 80, x1 = 535, top = yy - 6, bot = yy - 128, n = lineSeries.labels.length;
      const mx = Math.max(1, ...lineSeries.s.flatMap(s => s.v.filter(v => v !== null))) * 1.08, X_ = i => x0 + (n === 1 ? 0 : i * (x1 - x0) / (n - 1)), Y_ = v => bot + (top - bot) * v / mx;
      [0, .5, 1].forEach(f => { const v = mx / 1.08 * f; poly([[x0, Y_(v)], [x1, Y_(v)]], '#dfe2ea', .6); text(x0 - 6, Y_(v) - 3, kf(v), 7.5, false, '#7a8194', true); });
      const st = Math.ceil(n / 8); lineSeries.labels.forEach((l, i) => { if (i % st === 0 || i === n - 1) text(X_(i) - 6, bot - 12, l, 7.5, false, '#7a8194'); });
      lineSeries.s.forEach(s => poly(s.v.map((v, i) => v === null ? null : [X_(i), Y_(v)]).filter(Boolean), s.col, s.dash ? 1.2 : 2.2, s.dash));
      y -= 190;
    }
    // donut + legend
    if (X.cats.length) {
      yy = card(178, 'Where it went'); const cx = 120, cy = yy - 62, top = X.cats.slice(0, 6), rest = X.cats.slice(6).reduce((a, x) => a + x[1], 0), parts = top.concat(rest > 0 ? [['Other', rest]] : []);
      let a0 = Math.PI / 2; parts.forEach(([c, v], i) => { const a1 = a0 - v / (A.spent || 1) * Math.PI * 2; arc(cx, cy, 50, a0 - .02, a1 + .02, 18, c === 'Other' ? PAL[9] : PAL[i]); a0 = a1; });
      text(cx + 14, cy - 4, Math.round(parts[0][1] / (A.spent || 1) * 100) + '%', 15, true, '#1a1f2b', true);
      parts.forEach(([c, v], i) => { const ly = yy - 8 - i * 17; rect(230, ly - 1, 8, 8, c === 'Other' ? PAL[9] : PAL[i]); text(246, ly, String(c).slice(0, 34), 9.5); text(540, ly, kes(v) + '   ' + Math.round(v / (A.spent || 1) * 100) + '%', 9.5, true, '#1a1f2b', true); });
      y -= 178;
    }
    // budget bullets
    const L = X.lines.filter(x => x.plan > 0 && x.act > 0).sort((a, b) => b.act / b.plan - a.act / a.plan).slice(0, 8);
    if (L.length) { yy = card(34 + L.length * 26, 'Budget lines'); L.forEach((x, i) => { const p = x.act / x.plan, col = p > 1.001 ? '#e5484d' : p >= .8 ? '#f5a524' : '#1fb37a', ly = yy - i * 26; text(56, ly - 4, x.c, 9.5); text(540, ly - 4, Math.round(p * 100) + '%  ' + kes(x.act) + ' / ' + kes(x.plan), 9, true, col, true); rect(56, ly - 16, 484, 5, '#e3e6ee'); rect(56, ly - 16, Math.min(484, p / 1.25 * 484), 5, col); rect(56 + 484 / 1.25, ly - 18, 1.2, 9, '#1a1f2b'); }); y -= 34 + L.length * 26; }
    // habits
    if (A.spent > 0) {
      yy = card(162, 'Spending habits'); let x0 = 56; const sp = [['Fixed bills', D.fixed, '#6c8cff'], ['Needs', D.needs, '#1fb37a'], ['Wants', D.wants, '#ff5a36']];
      sp.forEach(([l, v, c]) => { const w = v / A.spent * 484; rect(x0, yy - 10, w, 10, c); x0 += w; }); sp.forEach(([l, v, c], i) => { rect(56 + i * 160, yy - 27, 7, 7, c); text(68 + i * 160, yy - 26, l + ' ' + Math.round(v / A.spent * 100) + '%', 9); });
      if (X.P.kind !== 'day') { const mx = Math.max(1, ...X.dow); ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].forEach((l, i) => { const a = .1 + .9 * X.dow[i] / mx, c = '#' + [255, 90, 54].map(v => Math.round(255 - (255 - v) * a).toString(16).padStart(2, '0')).join(''); rect(56 + i * 69, yy - 70, 62, 30, c); text(60 + i * 69, yy - 82, l + '  ' + kf(X.dow[i]), 8, false, '#555b6b'); }); }
      const stt = [['Typical spend', kf(D.median)], ['Top 3 lines', Math.round(D.top3 / A.spent * 100) + '%'], ['Under 1k', Math.round(D.smallV / A.spent * 100) + '%'], ['Savings rate', D.savRate === null ? '-' : Math.round(D.savRate) + '%']];
      stt.forEach(([l, v], i) => { text(56 + i * 125, yy - 102, l, 8.5, false, '#7a8194'); text(56 + i * 125, yy - 116, v, 12, true); });
      y -= 162;
    }
    if (D.months) { yy = card(96, 'The average month'); [['Income', kf(D.months.avgIncome)], ['Spending', kf(D.months.avgSpent)], ['Kept', kf(D.months.avgKept)]].forEach(([l, v], i) => { text(56 + i * 160, yy - 4, l, 8.5, false, '#7a8194'); text(56 + i * 160, yy - 20, v, 13, true); }); text(56, yy - 42, 'Money left over in ' + D.months.surplus + ' of ' + D.months.n + ' months  -  over budget in ' + D.months.overBudget + ' of ' + D.months.n + (D.months.steady !== null ? '  -  monthly swing +/-' + D.months.steady + '%' : ''), 9.5); y -= 96; }
    if (X.movers.length) { const mv = X.movers.slice(0, 4); yy = card(34 + mv.length * 16, 'Biggest changes'); mv.forEach((m, i) => { text(56, yy - 4 - i * 16, m.c, 10); text(540, yy - 4 - i * 16, (m.d > 0 ? '+' : '-') + kes(Math.abs(m.d)), 10, true, m.d > 0 ? '#e5484d' : '#1fb37a', true); }); y -= 34 + mv.length * 16; }
    if (X.bl.length) { yy = card(34 + X.bl.length * 16, 'Bills'); X.bl.forEach(([b, s], i) => { text(56, yy - 4 - i * 16, b.name, 10); text(540, yy - 4 - i * 16, s.norec ? 'No record' : s.done ? 'Paid ' + kes(s.paid) : s.paid ? kes(s.paid) + ' paid, ' + kes(s.left) + ' left' : 'Not paid (' + kes(s.amt) + ')', 10, true, s.done ? '#1fb37a' : s.paid ? '#c98100' : '#1a1f2b', true); }); y -= 34 + X.bl.length * 16; }
    if (X.goals.length && X.P.kind !== 'day' && X.P.kind !== 'week') { yy = card(34 + X.goals.length * 26, 'Goals'); X.goals.forEach(([g, s], i) => { const ly = yy - i * 26; text(56, ly - 4, g.name + ' - ' + kes(s.target) + ' by ' + monthLabel(dueOf(g)), 9.5); text(540, ly - 4, Math.round(s.pct) + '%', 10, true, '#1a1f2b', true); rect(56, ly - 16, 484, 5, '#e3e6ee'); rect(56, ly - 16, s.pct / 100 * 484, 5, '#6c8cff'); }); y -= 34 + X.goals.length * 26; }
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'], kids = [];
    pages.forEach((p, i) => { p.push('0.55 0.58 0.65 rg BT /F1 8 Tf 40 28 Td (' + pe('Kibubu  -  ' + X.P.label + '  -  made ' + new Date().toLocaleDateString('en-GB') + '  -  page ' + (i + 1) + ' of ' + pages.length) + ') Tj ET'); const c = p.join('\n'); objs.push('<< /Length ' + c.length + ' >>\nstream\n' + c + '\nendstream'); const cid = objs.length; objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + cid + ' 0 R >>'); kids.push(objs.length); });
    objs[1] = '<< /Type /Pages /Kids [' + kids.map(k => k + ' 0 R').join(' ') + '] /Count ' + kids.length + ' >>';
    let pdf = '%PDF-1.4\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(pdf.length); pdf += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xref = pdf.length;
    pdf += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    return new Blob([pdf], { type: 'application/pdf' });
  }
  let showAll = false;
  async function savePdf(X) {
    const blob = analysisPdf(X), fname = 'Kibubu report - ' + X.P.label.replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim() + '.pdf';
    try { const f = new File([blob], fname, { type: 'application/pdf' }); if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: fname }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = fname; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
  }
  // kept for the 1st-of-the-month notification link
  const report = ym => analyse(periodOf('month', ym + '-01'));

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
  .rplink{display:inline;padding:0;font:inherit;font-weight:700;color:var(--red);text-decoration:underline;text-underline-offset:2px}
  .rpempty{text-align:center;padding:26px 10px 6px;animation:gIn .6s cubic-bezier(.22,1,.36,1) both}.rpempty b{display:block;font:800 20px/1.25 var(--fh);margin:12px 0 8px}.rpempty p{color:var(--mute);font-size:14.5px;line-height:1.5;max-width:34ch;margin:0 auto 14px}
  .rpempty .mpadd{display:inline-flex;align-items:center;justify-content:center;width:auto;min-height:50px;padding:0 24px;border:0;border-radius:999px;background:var(--ink);color:var(--bg);font-weight:800;margin:4px 0 10px;box-shadow:0 10px 24px -12px rgba(0,0,0,.5)}
  .rpeic{width:72px;height:72px;margin:0 auto;border-radius:22px;display:grid;place-items:center;background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}.rpeic svg{width:38px;height:38px;fill:none;stroke:var(--mute);stroke-width:2.4;stroke-linecap:round}
  .bfl{display:grid;gap:8px;margin:6px 0 12px}.bfrow{display:flex;align-items:center;gap:10px;font-weight:600}.bfrow span{flex:1}.bfrow small{color:var(--mute);font-weight:500}.bfrow input[type=checkbox]{width:20px;height:20px}.bfa{width:96px;padding:8px 10px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font-size:16px;text-align:right}
  .rpbill{padding:4px 0 8px}.rpbill small{color:var(--mute);font-weight:500}.rpbill .rpbtrack{margin:2px 0 4px}.rpbsub{font-size:12.5px;color:var(--mute)}.rpbsub b{color:var(--ink)}
  .chkrow{display:flex!important;gap:10px;align-items:flex-start;font-weight:600;font-size:13.5px}.chkrow input{width:20px;height:20px;flex:none;margin-top:2px}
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
  .mpseg{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;background:var(--card);padding:4px;border-radius:14px;box-shadow:inset 0 0 0 1px var(--line)}
  .mpseg button{min-height:38px;border-radius:10px;font-weight:700;font-size:13.5px;color:var(--ink)}
  .mpseg button[aria-pressed=true]{background:var(--ink);color:var(--bg)}
  .mpnav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:10px 0 6px}
  .mpnav b{flex:1;text-align:center;font-size:15px}.mpnav button,.mpnav span{width:40px;height:40px;border-radius:50%;font-size:22px;color:var(--ink);background:var(--card);flex:none}.mpnav span{background:none}
  .mppdf{margin:4px 0 6px;border-style:solid}
  .mpins p{margin:0 0 8px;font-size:14px;line-height:1.45;padding-left:14px;position:relative}.mpins p:last-child{margin:0}
  .mpins p::before{content:'';position:absolute;left:0;top:.55em;width:6px;height:6px;border-radius:50%;background:var(--red)}
  .mpdonut{display:flex;gap:12px;align-items:center;flex-wrap:wrap;justify-content:center}.mpdonut>div{flex:1;min-width:150px}
  .mpdt{font:800 14px var(--fh);fill:var(--ink)}.mpds{font:500 11px var(--fb);fill:var(--mute)}
  .mpleg{display:flex;align-items:center;gap:8px;font-size:13px;padding:3px 0}.mpleg i{width:10px;height:10px;border-radius:3px;flex:none}.mpleg span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .mpcol{width:100%;height:150px;display:block}.mpax{font:500 9px var(--fb);fill:var(--mute)}
  .mplegrow{display:flex;gap:14px;justify-content:center;font-size:12px;color:var(--mute);margin-top:4px}.mplegrow i{display:inline-block;width:9px;height:9px;border-radius:2px;margin-right:5px}
  .mpbar2{position:relative;height:9px}.mpbar2 i{position:absolute;left:0;top:0;height:100%}
  .mpday{margin:12px 0 2px;font-size:12px;font-weight:800;letter-spacing:.04em;color:var(--mute);text-transform:uppercase}.mpday:first-child{margin-top:0}
  .mptx{border-bottom:1px solid var(--line);padding:7px 0}.mprow .pos{color:var(--pos,#1a7f4b)}
  .mpsub{margin:10px 0 6px;font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--mute)}.mpsub:first-child{margin-top:0}
  .mpstack{display:flex;height:14px;border-radius:8px;overflow:hidden;gap:2px;margin:2px 0 6px}.mpstack i{display:block;height:100%}
  .mpl3{justify-content:flex-start;flex-wrap:wrap;gap:4px 12px;margin:0 0 6px}
  /* 31.2 motion */
  #mp-body{view-transition-name:mpbody}
  .mptabs [aria-pressed=true]{view-transition-name:mppill}
  .mpseg [aria-pressed=true]{view-transition-name:rppill}
  .rphero{view-transition-name:rphero}
  ::view-transition-group(mppill),::view-transition-group(rppill){animation-duration:.42s;animation-timing-function:cubic-bezier(.2,.9,.25,1.15)}
  ::view-transition-group(rphero){animation-duration:.45s;animation-timing-function:cubic-bezier(.2,.8,.2,1)}
  ::view-transition-old(mpbody){animation:kbOut .24s cubic-bezier(.4,0,.2,1) both}
  ::view-transition-new(mpbody){animation:kbIn .4s cubic-bezier(.2,.8,.2,1) both}
  html[data-vt=back]::view-transition-old(mpbody){animation-name:kbOutB}
  html[data-vt=back]::view-transition-new(mpbody){animation-name:kbInB}
  .rpanim .rpcard,.rpanim .rphero{animation:rpRise .5s cubic-bezier(.2,.8,.2,1) both}
  .rpanim .rpcard:nth-of-type(2){animation-delay:.04s}.rpanim .rpcard:nth-of-type(3){animation-delay:.08s}.rpanim .rpcard:nth-of-type(4){animation-delay:.12s}.rpanim .rpcard:nth-of-type(5){animation-delay:.16s}.rpanim .rpcard:nth-of-type(n+6){animation-delay:.2s}
  .rpanim .rpdraw{stroke-dasharray:1;stroke-dashoffset:1;animation:rpDraw 1.1s .15s cubic-bezier(.3,.7,.2,1) forwards}
  .rpanim .rpdash{opacity:0;animation:rpFade .6s .1s forwards}
  .rpanim .rpareaf{opacity:0;animation:rpFade .9s .55s forwards}
  .rpanim .rpseg{stroke-dasharray:1;stroke-dashoffset:1;animation:rpDraw .7s cubic-bezier(.3,.7,.2,1) forwards}
  .rpanim .rpsweep{animation:rpSweep 1s .15s cubic-bezier(.2,.8,.2,1) both}
  .rpanim .rpgrow{transform-origin:left;animation:rpGrow .8s .1s cubic-bezier(.2,.8,.2,1) both}
  .rpanim .rppop{animation:rpPop .45s cubic-bezier(.2,.9,.3,1.3) both}
  .rpanim .rplist div,.rpanim .rpins{animation:rpRise .45s cubic-bezier(.2,.8,.2,1) both}
  @keyframes kbOut{to{opacity:0;transform:translateX(-26px) scale(.985);filter:blur(5px)}}
  @keyframes kbIn{from{opacity:0;transform:translateX(34px) scale(.985);filter:blur(5px)}}
  @keyframes kbOutB{to{opacity:0;transform:translateX(26px) scale(.985);filter:blur(5px)}}
  @keyframes kbInB{from{opacity:0;transform:translateX(-34px) scale(.985);filter:blur(5px)}}
  @keyframes rpRise{from{opacity:0;transform:translateY(14px)}}
  @keyframes rpDraw{to{stroke-dashoffset:0}}
  @keyframes rpFade{to{opacity:1}}
  @keyframes rpSweep{from{stroke-dasharray:0 var(--c)}to{stroke-dasharray:var(--p) var(--c)}}
  @keyframes rpGrow{from{transform:scaleX(0)}}
  @keyframes rpPop{from{opacity:0;transform:scale(.6)}}
  @media (prefers-reduced-motion:reduce){.rpanim *{animation:none!important;stroke-dashoffset:0!important;opacity:1!important}}
  /* 35.2 goals */
  .ghero{display:flex;justify-content:space-between;align-items:center;gap:12px;padding:18px 18px 18px 20px;border-radius:24px;background:radial-gradient(120% 140% at 100% 0%,#ff8a4c 0%,#ff5a36 45%,#e2401f 100%);color:#fff;margin:4px 0 14px;box-shadow:0 14px 34px -12px rgba(226,64,31,.55);animation:gIn .7s cubic-bezier(.22,1,.36,1) both}
  @keyframes gIn{from{opacity:0;transform:translateY(18px) scale(.97);filter:blur(6px)}}
  .ghero small{display:block;font-size:11.5px;font-weight:800;opacity:.85;text-transform:uppercase;letter-spacing:.1em}
  .ghero b{display:block;font:800 22px/1.15 var(--fh);margin:3px 0}.ghero span{font-size:13px;opacity:.95}
  .gorbit{width:78px;height:78px;flex:none;transform:rotate(-90deg)}.gorbit circle{fill:none;stroke-width:5.5}.go-t{stroke:rgba(255,255,255,.22)}
  .go-v{stroke:#fff;stroke-linecap:round;stroke-dashoffset:var(--off);animation:gringA 1.4s cubic-bezier(.22,1,.36,1) both}
  .gcard{position:relative;overflow:hidden;background:var(--card);border-radius:24px;padding:16px;box-shadow:inset 0 0 0 1px var(--line),0 10px 30px -14px rgba(0,0,0,.18);margin-bottom:12px;animation:gIn .7s cubic-bezier(.22,1,.36,1) both}
  .gcard:nth-of-type(2){animation-delay:.08s}.gcard:nth-of-type(3){animation-delay:.16s}.gcard:nth-of-type(n+4){animation-delay:.24s}
  .gcard::before{content:"";position:absolute;right:-70px;top:-90px;width:240px;height:240px;border-radius:50%;background:radial-gradient(circle,color-mix(in srgb,var(--gc) 24%,transparent),transparent 70%);pointer-events:none}
  .gst0,.gst1{--gc:#3d8bff}.gst2{--gc:#22a866}.gst3{--gc:#f0a21a}.gst4{--gc:#ff5a36}.gst5{--gc:#a84bff}
  .gtop{display:flex;align-items:center;gap:12px;position:relative}
  .gico{width:50px;height:50px;border-radius:16px;display:grid;place-items:center;font-size:27px;flex:none;background:color-mix(in srgb,var(--gc) 16%,var(--bg))}
  .gtt{flex:1;min-width:0}.gtt b{display:block;font:800 18px/1.2 var(--fh)}.gtt small{color:var(--mute);font-size:12.5px}
  .gedit{min-height:36px;padding:0 14px;border-radius:999px;background:var(--bg);color:var(--ink);font-weight:700;font-size:13px;box-shadow:inset 0 0 0 1px var(--line)}
  .gmid{display:flex;align-items:center;gap:16px;margin:14px 0 12px;position:relative}
  .gring{width:108px;height:108px;flex:none;transform:rotate(-90deg)}
  .gring circle{fill:none;stroke-width:9}.gtrk{stroke:color-mix(in srgb,var(--ink) 9%,transparent)}
  .gval{stroke:var(--gc);stroke-linecap:round;stroke-dashoffset:var(--off);animation:gringA 1.6s .25s cubic-bezier(.22,1,.36,1) both}
  @keyframes gringA{from{stroke-dashoffset:var(--c)}to{stroke-dashoffset:var(--off)}}
  .gpct{position:absolute;left:0;top:50%;transform:translateY(-50%);width:108px;text-align:center}.gpct b{display:block;font:900 27px/1 var(--fh)}.gpct small{font-size:10.5px;color:var(--mute);font-weight:800;text-transform:uppercase;letter-spacing:.06em}
  .gnums{display:grid;gap:4px;min-width:0}.gsaved{font:900 25px/1.05 var(--fh);color:var(--gc)}.gnums span{font-size:13.5px;color:var(--mute)}.gnums .gleft{color:var(--ink);font-weight:700}
  .gms{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:2px 0 12px;position:relative}
  .gms::before{content:"";position:absolute;left:12.5%;right:12.5%;top:17px;height:3px;border-radius:3px;background:color-mix(in srgb,var(--ink) 8%,transparent)}
  .gms span{display:grid;justify-items:center;gap:5px;font-size:11px;font-weight:700;color:var(--mute);position:relative}
  .gms i{width:36px;height:36px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:11px;background:var(--card);box-shadow:inset 0 0 0 2px color-mix(in srgb,var(--ink) 10%,transparent)}
  .gms .on{color:var(--ink)}.gms .on i{background:var(--gc);color:#fff;font-size:15px;box-shadow:0 6px 14px -6px var(--gc);animation:gMs .6s cubic-bezier(.34,1.56,.64,1) both}.gms span:nth-child(2) i{animation-delay:.1s}.gms span:nth-child(3) i{animation-delay:.2s}.gms span:nth-child(4) i{animation-delay:.3s}
  @keyframes gMs{from{transform:scale(.4);opacity:0}}
  .gline{font-size:15.5px;line-height:1.45;margin:2px 0 12px;font-weight:650}.gline em{font-style:normal;color:var(--mute);font-weight:500}
  .gpace{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:6px}
  .gpace div{background:var(--bg);border-radius:14px;padding:10px 6px;text-align:center}.gpace b{display:block;font:800 15px/1.15 var(--fh)}.gpace small{font-size:11px;color:var(--mute)}
  .gnext,.gtrack{font-size:13.5px;margin:8px 0 0;font-weight:650}.gtrack.up{color:var(--pos,#1a7f4b)}.gtrack.dn{color:#b7791f}
  .gfoot{display:flex;align-items:center;justify-content:space-between;gap:10px;margin-top:12px;font-size:12px;color:var(--mute)}
  .gadd{min-height:42px;padding:0 16px;border-radius:999px;background:var(--gc);color:#fff;font-weight:800;font-size:14px;flex:none;box-shadow:0 6px 16px color-mix(in srgb,var(--gc) 40%,transparent)}
  .gempty{text-align:center;padding:34px 16px 10px}.gemo{font-size:56px;display:inline-block}.gempty b{display:block;font:800 21px/1.2 var(--fh);margin:10px 0 6px}.gempty p{color:var(--mute);margin:0 auto 14px;max-width:30ch}
  @keyframes gfloat{50%{transform:translateY(-6px) rotate(-5deg)}}
  .gconf{position:absolute;inset:0;pointer-events:none;overflow:hidden;z-index:3}.gconf i{position:absolute;top:-10px;width:5px;height:11px;border-radius:1.5px;animation:gfall 1.7s cubic-bezier(.22,.61,.36,1) forwards}
  @keyframes gfall{to{transform:translate(var(--dx),460px) rotate(var(--r));opacity:0}}
  .gchg{width:100%;border-collapse:collapse;margin:6px 0 10px;font-size:14px}.gchg td{padding:6px 4px;border-top:1px solid var(--line)}.gchg td:first-child{color:var(--mute)}.gchg td:last-child{font-weight:700;text-align:right}
  @media (prefers-reduced-motion:reduce){.ghero,.gcard,.go-v,.gval,.gms .on i{animation:none!important}.gconf{display:none}}
  /* 35.2 report: morphs as you scroll */
  .mpbody:has(.rpwrap){background:radial-gradient(70% 14% at 90% 6%,rgba(255,90,54,.13),transparent 70%),radial-gradient(60% 12% at 0% 38%,rgba(61,139,255,.10),transparent 70%),radial-gradient(60% 12% at 100% 66%,rgba(168,75,255,.09),transparent 70%),radial-gradient(60% 12% at 10% 92%,rgba(34,168,102,.09),transparent 70%);background-attachment:local}
  .rpwrap{position:relative}
  .rpsticky{position:sticky;top:0;z-index:6;height:52px;margin:0 -16px -52px;padding:0 16px;display:flex;align-items:center;gap:10px;background:color-mix(in srgb,var(--bg) 78%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);box-shadow:0 1px 0 var(--line);opacity:0;pointer-events:none;font-size:13px}
  .rpsticky span{color:var(--mute);font-weight:700;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.rpsticky b{font:800 17px/1 var(--fh)}
  .rpsticky i{font-style:normal;min-width:34px;height:28px;padding:0 8px;border-radius:999px;display:grid;place-items:center;background:var(--ink);color:var(--bg);font-weight:800}
  .rpsticky::after{content:"";position:absolute;left:0;right:0;bottom:-1px;height:2px;background:linear-gradient(90deg,var(--red),color-mix(in srgb,var(--red) 55%,#ffc23d));transform-origin:left;transform:scaleX(0)}
  .rpwrap.rpstk .rpsticky{opacity:1;transition:opacity .25s}
  @supports (animation-timeline: view()) {
    .mpbody .rpwrap .rpsticky{animation:rpStick linear both;animation-timeline:scroll(nearest);animation-range:120px 220px}
    .mpbody .rpwrap .rpsticky::after{animation:rpProg linear both;animation-timeline:scroll(nearest)}
    .mpbody .rpwrap .rphero{animation:rpHeroOut linear both;animation-timeline:scroll(nearest);animation-range:0px 280px;transform-origin:50% 0}
    .mpbody .rpwrap .rpcard{animation:rpVin linear both,rpVout linear both;animation-timeline:view(),view();animation-range:entry 0% cover 30%,exit 0% exit 100%;transform-origin:50% 100%}
    .mpbody .rpwrap .rpkpis>*{animation:rpTile linear both;animation-timeline:view();animation-range:entry 0% cover 25%}
    .mpbody .rpwrap .rpdraw{animation:rpDraw linear both;animation-timeline:view();animation-range:entry 30% cover 50%}
    .mpbody .rpwrap .rpseg{animation:rpDraw linear both;animation-timeline:view();animation-range:entry 20% cover 45%}
    .mpbody .rpwrap .rpsweep{animation:rpSweep linear both;animation-timeline:view();animation-range:entry 20% cover 45%}
    .mpbody .rpwrap .rpgrow{animation:rpGrow linear both;animation-timeline:view();animation-range:entry 25% cover 45%}
    .mpbody .rpwrap .rppop{animation:rpPop linear both;animation-timeline:view();animation-range:entry 30% cover 45%}
    .mpbody .rpwrap .rpareaf,.mpbody .rpwrap .rpdash{animation:rpFade linear both;animation-timeline:view();animation-range:entry 40% cover 50%}
  }
  @keyframes rpStick{from{opacity:0;transform:translateY(-16px) scale(.97)}to{opacity:1;transform:none}}
  @keyframes rpProg{to{transform:scaleX(1)}}
  @keyframes rpHeroOut{to{transform:perspective(1200px) scale(.92) rotateX(8deg) translateY(18px);opacity:.2;filter:blur(3px)}}
  @keyframes rpVin{from{opacity:0;transform:perspective(1200px) translateY(56px) rotateX(12deg) scale(.94);filter:blur(8px)}to{opacity:1;transform:none;filter:none}}
  @keyframes rpVout{to{opacity:.45;transform:perspective(1200px) translateY(-12px) rotateX(-6deg) scale(.96);filter:blur(2px)}}
  @keyframes rpTile{from{opacity:0;transform:translateY(22px) scale(.94)}to{opacity:1;transform:none}}
  .rpwrap.rpio .rpcard{opacity:0;transform:perspective(900px) translateY(60px) rotateX(20deg) scale(.88);filter:blur(6px);transition:opacity .6s,transform .7s cubic-bezier(.2,.8,.2,1),filter .6s}
  .rpwrap.rpio .rpcard.rpvis{opacity:1;transform:none;filter:none}
  @media (prefers-reduced-motion:reduce){.rpwrap *,.rpwrap *::after{animation:none!important}.rpwrap.rpio .rpcard{opacity:1;transform:none;filter:none}.rpsticky{display:none}}

  /* 31.2 report look */
  .rphero{background:radial-gradient(120% 140% at 100% 0%,#2b3a67 0%,#141a2a 45%,#0d111b 100%);color:#fff;border-radius:24px;padding:18px 18px 14px;margin:6px 0 12px;box-shadow:0 14px 34px rgba(13,17,27,.28)}
  .rph1{display:flex;justify-content:space-between;align-items:center;gap:10px}
  .rphero small{font-size:11.5px;letter-spacing:.08em;text-transform:uppercase;color:#aab2c5;font-weight:700}
  .rpbig{font:800 32px/1.05 var(--fh);letter-spacing:-.02em;margin:4px 0 8px}
  .rpchip{display:inline-block;font-size:12px;font-weight:800;padding:4px 10px;border-radius:999px}.rpchip.up{background:rgba(255,107,107,.18);color:#ff9b8a}.rpchip.down{background:rgba(62,224,161,.16);color:#3ee0a1}
  .rpfc{margin:8px 0 0;font-size:12.5px;color:#cfd5e3}
  .rpring{flex:none}.rpringv{font:800 20px var(--fh);fill:#fff}.rprings{font:600 9.5px var(--fb);fill:#aab2c5}
  .rpkpis{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:8px;margin-top:14px;padding-top:12px;border-top:1px solid rgba(255,255,255,.1)}
  .rpkpis b{display:block;font:800 17px/1.2 var(--fh);margin-top:3px}.rpkpis b.neg{color:#ff9b8a}
  .rpcard{background:var(--card);border-radius:20px;padding:16px;margin-bottom:12px;box-shadow:0 1px 0 var(--line),0 8px 24px rgba(15,20,32,.06)}
  .rpcard h5{margin:0 0 12px;font:800 15px var(--fh);letter-spacing:-.01em}
  .rpscore{display:flex;gap:14px;align-items:center}.rpscore small{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);font-weight:700}.rpscore b{display:block;font:800 20px var(--fh);margin:2px 0}.rpscore p{margin:0;font-size:12.5px;color:var(--mute);line-height:1.4}
  .rpscv{font:800 18px var(--fh);fill:var(--ink)}
  .rpins{display:flex;gap:10px;margin:0 0 10px;font-size:14px;line-height:1.45}.rpins:last-child{margin:0}.rpins i{flex:none;width:22px;height:22px;border-radius:50%;background:color-mix(in srgb,#ff5a36 14%,transparent);color:#ff5a36;font:800 11.5px/22px var(--fb);text-align:center;font-style:normal}
  .rpwatch{box-shadow:inset 3px 0 0 #f5a524,0 8px 24px rgba(15,20,32,.06)}
  .rprow{display:flex;justify-content:space-between;gap:12px;font-size:14px;padding:5px 0}.rprow b{font-variant-numeric:tabular-nums;white-space:nowrap}.rprow .neg{color:#e5484d}.rprow .pos{color:#1fb37a}
  .rpmute{color:var(--mute);font-size:12px}.rpnote{margin:8px 0 0}
  .rpchart{width:100%;height:auto;display:block}.rpgrid{stroke:var(--line);stroke-width:1}.rpax{font:500 9px var(--fb);fill:var(--mute)}
  .rpkey{display:flex;gap:16px;justify-content:center;font-size:12px;color:var(--mute);margin-top:6px}.rpkey i{display:inline-block;width:14px;height:8px;border-radius:3px;margin-right:6px;vertical-align:middle}
  .rpdonut{display:flex;align-items:center;gap:14px;flex-wrap:wrap;justify-content:center}.rpdv{font:800 22px var(--fh);fill:var(--ink)}.rpds{font:600 10px var(--fb);fill:var(--mute)}
  .rplist{flex:1;min-width:170px}.rplist div{display:flex;align-items:center;gap:8px;font-size:13px;padding:4px 0}.rplist i{width:10px;height:10px;border-radius:50%;flex:none}.rplist span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.rplist b{font-variant-numeric:tabular-nums}.rplist em{font-style:normal;color:var(--mute);width:34px;text-align:right}
  .rpbul{margin-bottom:12px}.rpbt{display:flex;justify-content:space-between;font-size:13.5px;margin-bottom:5px}.rpbt span{font-weight:600}
  .rpbtrack{position:relative;height:8px;border-radius:8px;background:color-mix(in srgb,var(--ink) 9%,transparent);overflow:visible;margin:2px 0}.rpbtrack i{position:absolute;left:0;top:0;bottom:0;border-radius:8px}.rpbtrack u{position:absolute;top:-3px;bottom:-3px;width:2px;background:var(--ink);opacity:.55;border-radius:2px}
  .rpbul small{font-size:11.5px;color:var(--mute)}
  .rpsplit{display:flex;gap:3px;height:16px;border-radius:9px;overflow:hidden}.rpsplit i{display:block}
  .rpsplitk{display:flex;justify-content:space-between;margin:8px 0 4px}.rpsplitk div{display:flex;align-items:center;gap:6px;font-size:12.5px}.rpsplitk i{width:9px;height:9px;border-radius:3px}.rpsplitk b{font-weight:800}
  .rpsub{margin:14px 0 8px;font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--mute);font-weight:800}
  .rpheat{display:grid;grid-template-columns:repeat(7,1fr);gap:6px}.rpheat div{text-align:center}.rpheat i{display:block;height:34px;border-radius:9px}.rpheat span{display:block;font-size:11px;font-weight:800;margin-top:4px}.rpheat small{font-size:10px;color:var(--mute)}
  .rpstats{display:grid;grid-template-columns:repeat(auto-fit,minmax(70px,1fr));gap:8px;margin-top:14px}.rpstats div{background:color-mix(in srgb,var(--ink) 4%,transparent);border-radius:14px;padding:10px}.rpstats small{display:block;font-size:10.5px;color:var(--mute);font-weight:700;letter-spacing:.04em;text-transform:uppercase}.rpstats b{font:800 17px/1.3 var(--fh)}.rpstats b.neg{color:#e5484d}
  .rppdf{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;min-height:50px;border-radius:16px;background:var(--ink);color:var(--bg);font-weight:800;margin:4px 0 10px}
  .mpaddsv{margin:10px 0 0;min-height:42px;border-style:solid}
  .mpbtns .pri{background:var(--red);color:var(--on-acc,#111);box-shadow:none}`;
  document.head.appendChild(css);
  const P = document.createElement('section'); P.id = 'mp'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Money plan');
  P.innerHTML = '<header><b>Money plan</b><button id="mp-x" aria-label="Close">✕</button></header><div class="mptabs" id="mp-tabs"></div><div class="mpbody" id="mp-body"></div>';
  document.body.appendChild(P);
  let tab = 'bills', rp = { kind: 'month', ref: null }, edit = null;
  const TABS = [['bills', 'Bills'], ['goals', 'Goals'], ['fuliza', 'Fuliza'], ['report', 'Report']];
  function open(t, arg) { tab = t || tab; if (t === 'report') { rp = arg && /^\d{4}-\d{2}$/.test(arg) ? { kind: 'month', ref: arg + '-01' } : arg && /^(day|week|month|year|all)$/.test(arg) ? { kind: arg, ref: null } : rp; } showAll = false; edit = null; P.hidden = false; draw(); }
  function close() { if (edit) { edit = null; draw(); return; } P.hidden = true; }
  $('mp-x').onclick = close;
  const ORD = ['bills', 'goals', 'fuliza', 'report'], PER = ['day', 'week', 'month', 'year', 'all'];
  function morph(fn, dir) {   // 31.2: the selected pill glides to its new place, the content slides in the direction you moved
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !document.startViewTransition) return fn();
    document.documentElement.dataset.vt = dir < 0 ? 'back' : 'fwd';
    const v = document.startViewTransition(fn); v.finished.finally(() => delete document.documentElement.dataset.vt);
  }
  function draw() {
    $('mp-tabs').innerHTML = TABS.map(([k, l]) => '<button data-t="' + k + '" aria-pressed="' + (k === tab) + '">' + l + '</button>').join('');
    $('mp-tabs').querySelectorAll('[data-t]').forEach(b => b.onclick = () => { if (b.dataset.t === tab) return; const d = ORD.indexOf(b.dataset.t) - ORD.indexOf(tab); morph(() => { tab = b.dataset.t; edit = null; showAll = false; draw(); }, d); });
    const B = $('mp-body'); B.classList.remove('rpanim'); void B.offsetWidth; B.classList.add('rpanim'); B.innerHTML = tab === 'bills' ? billsHtml() : tab === 'goals' ? goalsHtml() : tab === 'fuliza' ? fulizaHtml() : reportTab();
    bind(B); B.scrollTop = 0;
    if (tab === 'goals' && !edit) { setTimeout(() => celebrate(B), 900); LS.set('kibubu-goalview', gView + 1); }
    const W = B.querySelector('.rpwrap');
    if (W && !(window.CSS && CSS.supports && CSS.supports('animation-timeline: view()'))) {   // 35.2: older browsers get the same reveal from an observer
      W.classList.add('rpio');
      if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('rpvis'); io.unobserve(e.target); } }), { root: B, threshold: .12 }); W.querySelectorAll('.rpcard').forEach(c => io.observe(c)); }
      else W.querySelectorAll('.rpcard').forEach(c => c.classList.add('rpvis'));
      B.onscroll = () => W.classList.toggle('rpstk', B.scrollTop > 170);
    } else B.onscroll = null;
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
      + ((b.id === 'rent' || /^rent$/i.test(b.cat || '')) ? '<label class="w chkrow"><input type="checkbox" id="bf-with"' + (b.with !== '' ? ' checked' : '') + '> Paid together with Water. Rent stays fixed at this amount and the rest of a payment is water.</label>' : '')
      + '<label class="w">Who pays<select id="bf-w"><option value="henry"' + (b.who === 'henry' ? ' selected' : '') + '>Henry</option><option value="essie"' + (b.who === 'essie' ? ' selected' : '') + '>Essie</option><option value="both"' + (b.who === 'both' ? ' selected' : '') + '>Both</option></select></label>'
      + '</div><div class="mpbtns">' + (edit.i >= 0 ? '<button id="bf-del">Remove</button>' : '') + '<button id="bf-x">Cancel</button><button class="pri" id="bf-s">Save</button></div></div>';
  }
  /* 35.2: goals that motivate. Each card: an icon for the goal, an animated ring, milestones (25/50/75/100%), the next milestone,
     the daily/weekly/monthly pace, ahead/behind (goals with a start date), and an encouraging line that changes each time you look.
     Crossing a milestone shows confetti once per phone (localStorage kibubu-goalms). */
  const GICON = [[/\btv\b|television|screen/i, '📺'], [/\bcar\b|vehicle|motor|probox|vitz/i, '🚗'], [/house|home|plot|land|build/i, '🏡'], [/school|fees|college|uni|course|degree/i, '🎓'], [/trip|holiday|travel|vacation|mombasa|safari|tour/i, '✈️'], [/phone|iphone|samsung/i, '📱'], [/wedding|ring|dowry|ruracio/i, '💍'], [/emergency|rainy|buffer|cushion/i, '☂️'], [/laptop|computer|\bpc\b|macbook/i, '💻'], [/business|stock|capital|shop\b/i, '💼'], [/baby|birth|maternity/i, '👶'], [/christmas|xmas|gift|birthday/i, '🎁'], [/fridge|cooker|sofa|furniture|\bbed\b|oven/i, '🛋️'], [/salon|beauty|hair/i, '💇🏾'], [/health|hospital|medical|insurance/i, '🩺'], [/invest|shares|mmf|bond/i, '📈']];
  const gIcon = g => (GICON.find(([re]) => re.test(g.name || '')) || [0, '🎯'])[1];
  const GFLAV = [[/\btv\b|television|screen/i, 'Movie nights in big-screen size are loading.'], [/\bcar\b|vehicle|motor/i, 'The open road is calling your name.'], [/house|home|plot|land|build/i, 'A place of your own, brick by brick.'], [/school|fees|college|course/i, 'Money in a brain never loses value.'], [/trip|holiday|travel|mombasa|safari/i, 'Sun, sand and zero regrets ahead.'], [/emergency|rainy|buffer/i, 'Peace of mind, one deposit at a time.'], [/wedding|ring|dowry|ruracio/i, 'Love, but make it fully funded.'], [/phone|laptop|computer/i, 'Upgrade season is coming.'], [/business|stock|capital/i, 'Every empire starts with a little capital.']];
  const gFlav = g => (GFLAV.find(([re]) => re.test(g.name || '')) || [0, ''])[1];
  const MS = [[25, 'Quarter'], [50, 'Halfway'], [75, 'Almost'], [100, 'Done']];
  const GLINES = [
    ['Every big thing starts with one small deposit. {name} has officially begun.', 'The hardest part of any goal is starting. You have started.', '{day} a day. That is the whole secret.', 'Small and steady beats big and someday.', 'Future you is already making room for {name}.'],
    ['You are off the starting line. {next} more and the first milestone is yours.', 'Momentum is building. Keep feeding it.', 'Look at that ring move: {pct}% and climbing.', 'One deposit at a time, {name} is becoming real.', '{week} a week and this thing flies.'],
    ['A quarter of the way there. That is not luck, that is discipline.', 'Halfway is only {next} away. You can see it from here.', 'You already did the hardest stretch: the beginning.', '{pct}% done. Not bad for something that started as an idea.', 'Keep this pace and {name} arrives right on time.'],
    ['More than halfway! From here it is downhill.', 'Past the middle. {name} is now closer than it is far.', 'Over half saved. Picture the day you finally get it.', 'Halfway heroes keep going. {left} to go.', 'The second half always goes faster. Watch.'],
    ['The finish line is in sight: {left} left.', 'So close you can almost touch it. Do not stop now.', 'Final stretch. {week} a week brings it home.', 'This is where champions finish. You are one of them.', 'One more push and {name} is yours.'],
    ['Done! You actually did it. Go enjoy {name}. 🎉', 'Goal smashed. You earned every single shilling.', 'Fully funded. Take a bow, then pick your next dream.']
  ];
  const stageOf = pct => pct >= 100 ? 5 : pct >= 75 ? 4 : pct >= 50 ? 3 : pct >= 25 ? 2 : pct >= 10 ? 1 : 0;
  function gPace(g, s) {
    const end = new Date(+dueOf(g).slice(0, 4), +dueOf(g).slice(5, 7), 0, 12), days = Math.max(1, Math.ceil((end - dOf(today())) / 864e5) + 1);
    const day = s.left / days, nx = MS.find(([m]) => m > s.pct), next = nx ? Math.max(0, nx[0] / 100 * s.target - s.cur) : 0;
    let ahead = null;
    if (g.start && s.target) { const st = dOf(g.start), tot = Math.max(1, (end - st) / 864e5), el = Math.min(tot, Math.max(0, (dOf(today()) - st) / 864e5)); ahead = s.cur - s.target * el / tot; }
    return { days, day, week: day * 7, month: s.per, next, nextName: nx ? nx[1] : '', ahead };
  }
  const gLabel = g => String(g.name || '').replace(/^\s*(buy(ing)?|get(ting)?|save (up )?for|saving for|pay(ing)? for|purchase)\s+(a|an|the|my|our)?\s*/i, '').replace(/\btv\b/ig, 'TV').replace(/^./, c => c.toUpperCase()) || g.name;
  const gFill = (t, g, s, p) => t.replace(/\{name\}/g, esc(gLabel(g))).replace(/\{left\}/g, kes(Math.ceil(s.left))).replace(/\{day\}/g, kes(Math.ceil(p.day))).replace(/\{week\}/g, kes(Math.ceil(p.week))).replace(/\{next\}/g, kes(Math.ceil(p.next))).replace(/\{pct\}/g, Math.floor(s.pct));
  let gView = 0;
  function goalsHtml() {
    if (edit && edit.kind === 'goal') return goalForm(edit.v);
    const G = goals(); gView = (LS.get('kibubu-goalview', 0) || 0);
    if (!G.length) return '<div class="gempty"><div class="gemo">🎯</div><b>Give your money a destination</b><p>A TV, a trip, an emergency fund. Set a goal and Kibubu cheers you on 5 times a day.</p></div><button class="mpadd gaddbig" id="mp-addg">+ Set my first goal</button>';
    const St = G.map(g => goalStatus(g)), msTot = St.reduce((a, s) => a + MS.filter(([m]) => s.pct >= m).length, 0), best = St.reduce((b, s, i) => s.pct < 100 && (!b || s.pct > b.s.pct) ? { s, g: G[i] } : b, null);
    const top = '<div class="ghero"><div><small>Your goals</small><b>' + G.length + (G.length === 1 ? ' dream' : ' dreams') + ' in motion</b><span>' + msTot + (msTot === 1 ? ' milestone' : ' milestones') + ' reached' + (best ? ' · closest: ' + esc(gLabel(best.g)) + ' at ' + Math.floor(best.s.pct) + '%' : '') + '</span></div>'
      + '<svg class="gorbit" viewBox="0 0 100 100" aria-hidden="true">' + St.slice(0, 4).map((s, k) => { const r = 44 - k * 10, C = 2 * Math.PI * r; return '<circle cx="50" cy="50" r="' + r + '" class="go-t"/><circle cx="50" cy="50" r="' + r + '" class="go-v" style="stroke-dasharray:' + C.toFixed(1) + ';--c:' + C.toFixed(1) + ';--off:' + (C * (1 - Math.min(100, s.pct) / 100)).toFixed(1) + ';animation-delay:' + (.15 + k * .12).toFixed(2) + 's"/>'; }).join('') + '</svg></div>';
    return top + G.map((g, i) => {
      const s = St[i], p = gPace(g, s), stg = stageOf(s.pct), pool = GLINES[stg], line = gFill(pool[(gView + i) % pool.length], g, s, p);
      const C = 2 * Math.PI * 42, off = C * (1 - Math.min(100, s.pct) / 100), w = ownerOf(g), manual = !g.acct && g.who;
      const chip = w === 'both' ? 'Shared' : name(w) + '’s';
      return '<div class="gcard gst' + stg + '" data-gid="' + esc(g.id) + '"><div class="gtop"><span class="gico" aria-hidden="true">' + gIcon(g) + '</span><div class="gtt"><b>' + esc(g.name) + '</b><small>' + esc(chip) + ' goal · by ' + esc(monthLabel(dueOf(g))) + '</small></div><button class="gedit" data-gi="' + i + '" aria-label="Edit ' + esc(g.name) + '">Edit</button></div>'
        + '<div class="gmid"><svg class="gring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="42" class="gtrk"/><circle cx="50" cy="50" r="42" class="gval" style="stroke-dasharray:' + C.toFixed(1) + ';--c:' + C.toFixed(1) + ';--off:' + off.toFixed(1) + '"/></svg><div class="gpct"><b>' + Math.floor(s.pct) + '%</b><small>' + (s.pct >= 100 ? 'done' : 'there') + '</small></div>'
        + '<div class="gnums"><b class="gsaved">' + kes(Math.round(s.cur)) + '</b><span>saved of ' + kes(s.target) + '</span>' + (s.left > 0 ? '<span class="gleft">' + kes(Math.ceil(s.left)) + ' to go · ' + p.days + (p.days === 1 ? ' day' : ' days') + ' left</span>' : '<span class="gleft">Fully funded 🎉</span>') + '</div></div>'
        + '<div class="gms">' + MS.map(([m, l]) => '<span class="' + (s.pct >= m ? 'on' : '') + '"><i>' + (s.pct >= m ? '✓' : m + '%') + '</i>' + l + '</span>').join('') + '</div>'
        + '<p class="gline">' + line + (stg < 5 && gFlav(g) ? ' <em>' + esc(gFlav(g)) + '</em>' : '') + '</p>'
        + (s.left > 0 ? '<div class="gpace"><div><b>' + kes(Math.ceil(p.day)) + '</b><small>a day</small></div><div><b>' + kes(Math.ceil(p.week)) + '</b><small>a week</small></div><div><b>' + kes(Math.ceil(p.month)) + '</b><small>a month</small></div></div>'
          + (p.next > 0 && p.nextName !== 'Done' ? '<p class="gnext">🏁 ' + kes(Math.ceil(p.next)) + ' more unlocks <b>' + p.nextName + '</b></p>' : '')
          + (p.ahead !== null ? '<p class="gtrack ' + (p.ahead >= 0 ? 'up' : 'dn') + '">' + (p.ahead >= 0 ? '🚀 Ahead of schedule by ' + kes(Math.floor(p.ahead)) : '⏳ ' + kes(Math.ceil(-p.ahead)) + ' behind the plan. A little extra this week catches you up.') + '</p>' : '') : '')
        + '<div class="gfoot"><span>' + (w === 'both' ? 'Reminders to both of you' : 'Reminders to ' + esc(name(w))) + ' · ' + (manual ? 'money added by hand' : g.acct && g.acct !== '*all' ? 'tracks ' + esc(g.acct) : 'tracks all savings') + '</span>' + (manual && s.left > 0 ? '<button class="gadd" data-addsv="' + esc(g.id) + '">+ Add saving</button>' : '') + '</div></div>';
    }).join('') + '<button class="mpadd" id="mp-addg">+ Add another goal</button>';
  }
  function confetti(host) {
    if (!host || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = document.createElement('div'); box.className = 'gconf'; const gc = getComputedStyle(host).getPropertyValue('--gc').trim() || '#ff5a36', cols = [gc, gc, '#e8b54a', 'color-mix(in srgb,' + gc + ' 45%,#fff)'];
    for (let i = 0; i < 22; i++) { const e = document.createElement('i'); e.style.cssText = 'left:' + (8 + Math.random() * 84) + '%;background:' + cols[i % 4] + ';--dx:' + (Math.random() * 90 - 45).toFixed(0) + 'px;--r:' + (Math.random() * 540 - 270).toFixed(0) + 'deg;animation-delay:' + (Math.random() * .18).toFixed(2) + 's;animation-duration:' + (1.5 + Math.random() * .7).toFixed(2) + 's'; box.appendChild(e); }
    host.appendChild(box); setTimeout(() => box.remove(), 1900);
  }
  function celebrate(B) {   // once per milestone per phone; the first look at a goal only remembers where it is
    const seen = LS.get('kibubu-goalms', {}) || {}; let ch = false;
    goals().forEach(g => { const s = goalStatus(g), hit = MS.filter(([m]) => s.pct >= m).pop(), lvl = hit ? hit[0] : 0;
      if (seen[g.id] === undefined) { seen[g.id] = lvl; ch = true; return; }
      if (lvl > seen[g.id]) { seen[g.id] = lvl; ch = true; const card = B.querySelector('[data-gid="' + CSS.escape(g.id) + '"]'); confetti(card); K().toast(lvl >= 100 ? g.name + ' is fully funded! 🎉' : hit[1] + ' milestone on ' + g.name + '! ' + lvl + '% there 🎉'); }
      else if (lvl < seen[g.id]) { seen[g.id] = lvl; ch = true; } });
    if (ch) LS.set('kibubu-goalms', seen);
  }
  function goalChanges(o, v) {
    const L = [];
    if (o.name !== v.name) L.push(['Name', esc(o.name), esc(v.name)]);
    if (+o.target !== +v.target) L.push(['Target', kes(o.target), kes(v.target)]);
    if (dueOf(o) !== v.due) L.push(['By', monthLabel(dueOf(o)), monthLabel(v.due)]);
    const tr = g => !g.acct && g.who ? 'Money added by hand' : g.acct && g.acct !== '*all' ? 'Balance of ' + g.acct : 'All savings together';
    if (tr(o) !== tr(v)) L.push(['Progress counted from', esc(tr(o)), esc(tr(v))]);
    if (ownerOf(o) !== v.who) L.push(['Whose goal', esc(ownerOf(o) === 'both' ? 'Both of you' : name(ownerOf(o))), esc(v.who === 'both' ? 'Both of you' : name(v.who))]);
    if ((+o.saved || 0) !== (+v.saved || 0) && !v.acct) L.push(['Saved by hand', kes(+o.saved || 0), kes(+v.saved || 0)]);
    return L;
  }
  function goalForm(g) {
    const A = K().ACCTS(), w = ownerOf(g);
    return '<div class="mpcard"><div class="mpform">'
      + '<label class="w">Goal<input id="gf-n" value="' + esc(g.name || '') + '" placeholder="e.g. 65 inch TV"></label>'
      + '<label>Target (KES)<input id="gf-t" inputmode="decimal" value="' + (g.target || '') + '"></label>'
      + '<label>By (month)<input id="gf-b" type="month" value="' + esc(dueOf(g)) + '"></label>'
      + '<label class="w">How progress is counted<select id="gf-a"><option value=""' + (!g.acct && g.who ? ' selected' : '') + '>Money I add to this goal</option><option value="*all"' + (g.acct === '*all' || (!g.acct && !g.who) ? ' selected' : '') + '>All savings together</option>' + A.map(x => '<option' + (x === g.acct ? ' selected' : '') + ' value="' + esc(x) + '">Balance of ' + esc(x) + '</option>').join('') + '</select></label>'
      + '<label class="w">Already saved for it (KES)<input id="gf-s" inputmode="decimal" value="' + (+g.saved || '') + '" placeholder="only for Money I add"></label>'
      + '<label class="w">Whose goal (gets the reminders 5 times a day)<select id="gf-w"><option value="henry"' + (w === 'henry' ? ' selected' : '') + '>Henry</option><option value="essie"' + (w === 'essie' ? ' selected' : '') + '>Essie</option><option value="both"' + (w === 'both' ? ' selected' : '') + '>Both of us (shared)</option></select></label>'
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
  /* 35.5: a period with no entries at all (tracking paused) */
  function gapAround(P) {
    const ds = rowsAll().map(x => x.d).sort(), before = ds.filter(d => d < P.from).pop(), after = ds.find(d => d > P.to);
    const f = d => dOf(d).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    return before && after ? 'between ' + f(before) + ' and ' + f(after) : before ? 'after ' + f(before) : after ? 'before ' + f(after) : '';
  }
  function emptyPeriod(Pd) {
    const g = gapAround(Pd), isMonth = rp.kind === 'month' && Pd.to >= firstDay();   // no back-filling before tracking began
    return '<div class="rpempty"><div class="rpeic" aria-hidden="true"><svg viewBox="0 0 48 48"><rect x="8" y="10" width="32" height="30" rx="6"/><path d="M8 18h32M16 6v8M32 6v8M18 28h12"/></svg></div><b>Nothing was recorded for ' + esc(Pd.label) + '</b>'
      + '<p>Neither Kibubu nor the workbook has any entries ' + (g ? g : 'for this period') + ', so there is nothing honest to analyse. Your bills were probably paid; they just were not logged.</p>'
      + (isMonth && bills().length ? '<button class="mpadd" id="rp-backfill">Record ' + esc(Pd.label.split(' ')[0]) + '’s bills</button><p class="mpmute">Adds the bills you tick as paid, dated on their due dates. You choose whether they come out of an account.</p>' : '') + '</div>';
  }
  function backfill(ym) {
    const L = bills(), A = K().ACCTS(), lab = monthLabel(ym);
    K().dialog('<h3>Record ' + esc(lab) + '’s bills</h3><p>Tick what was paid and check the amounts. Each is logged as an expense on its due date.</p><div class="bfl">'
      + L.map((b, i) => '<label class="bfrow"><input type="checkbox" data-bf="' + i + '" checked><span>' + esc(b.name) + '<small> · ' + ord(b.due) + ' ' + esc(lab.split(' ')[0]) + '</small></span><input class="bfa" data-bfa="' + i + '" inputmode="decimal" value="' + (+b.amt || '') + '"></label>').join('')
      + '</div><label style="font-weight:600;font-size:14px">Paid from<select id="bf-acc" class="dlg-in" style="font-size:16px"><option value="">No account (balances stay as they are)</option>' + A.map(a => '<option>' + esc(a) + '</option>').join('') + '</select></label>'
      + '<div class="btns"><button class="btn red" id="bf-y">Record them</button><button class="btn ghost" id="bf-n">Cancel</button></div>', c => {
      $('bf-n').onclick = c;
      $('bf-y').onclick = async () => {
        const acct = $('bf-acc').value, pick = L.map((b, i) => ({ b, on: document.querySelector('[data-bf="' + i + '"]').checked, amt: +String(document.querySelector('[data-bfa="' + i + '"]').value).replace(/,/g, '') || 0 })).filter(x => x.on && x.amt > 0);
        if (!pick.length) return c();
        c();
        for (const x of pick) await K().addEntry({ type: 'Expenses', cat: x.b.cat, amt: String(x.amt), d: ym + '-' + pad(Math.min(x.b.due, 28)), acct, note: x.b.name + ' (recorded later)' });
        K().toast(pick.length + (pick.length === 1 ? ' bill' : ' bills') + ' recorded for ' + lab + ' · KES ' + fmt(pick.reduce((a, x) => a + x.amt, 0)));
        setTimeout(() => draw(), 400);
      };
    });
  }
  function reportTab() {
    if (!WBR) { wbRows().then(() => { if (tab === 'report' && !P.hidden) draw(); }); return '<p class="mpmute">Loading your history…</p>'; }
    const Pd = periodOf(rp.kind, rp.ref || today()), X = analyse(Pd); curX = X;
    return '<div class="mpseg">' + [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All']].map(([k, l]) => '<button data-rk="' + k + '" aria-pressed="' + (k === rp.kind) + '">' + l + '</button>').join('') + '</div>'
      + '<div class="mpnav">' + (rp.kind === 'all' ? '<span></span>' : '<button id="rp-prev" aria-label="Earlier">‹</button>') + '<b>' + esc(Pd.label) + '</b>' + (rp.kind === 'all' || Pd.to >= today() ? '<span></span>' : '<button id="rp-next" aria-label="Later">›</button>') + '</div>'
      + (!X.logged && rp.kind !== 'all' ? emptyPeriod(Pd) : '<div class="rpwrap"><div class="rpsticky" aria-hidden="true"><span>' + esc(Pd.label) + '</span><b>Spent ' + kes(X.A.spent) + '</b><i>' + X.score + '</i></div>' + analysisHtml(X) + '</div>') + (!X.logged && rp.kind !== 'all' ? '' : '<button class="rppdf" id="rp-pdf"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 3v12m0 0-4-4m4 4 4-4M5 21h14"/></svg>Save as PDF</button>');
  }
  let curX = null;
  function saveList(key, list, note) { K().setSetting(key, list); K().toast(note); }
  function bind(B) {
    B.querySelectorAll('[data-bi]').forEach(b => b.onclick = () => { const i = +b.dataset.bi; edit = { kind: 'bill', i, v: Object.assign({}, bills()[i]) }; draw(); });
    if ($('mp-addb')) $('mp-addb').onclick = () => { edit = { kind: 'bill', i: -1, v: { id: 'b' + Date.now().toString(36), name: '', cat: 'Wifi', amt: '', due: 10, days: [7, 8, 9], match: [], who: S().who } }; draw(); };
    if ($('bf-s')) {
      $('bf-x').onclick = () => { edit = null; draw(); };
      $('bf-s').onclick = () => {
        const days = $('bf-r').value.split(/[^0-9]+/).map(Number).filter(n => n >= 1 && n <= 31), due = Math.min(31, Math.max(1, +$('bf-d').value || 1));
        const v = Object.assign(edit.v, { name: $('bf-n').value.trim() || $('bf-c').value, cat: $('bf-c').value, amt: +String($('bf-a').value).replace(/,/g, '') || 0, due, days: days.length ? days : [Math.max(1, due - 3), Math.max(1, due - 2), Math.max(1, due - 1)], match: $('bf-m').value.split(',').map(x => x.trim()).filter(Boolean), who: $('bf-w').value }, $('bf-with') ? { with: $('bf-with').checked ? 'water' : '' } : {});
        const L = bills().slice(); if (edit.i >= 0) L[edit.i] = v; else L.push(v); edit = null; saveList('bills', L, 'Saved. Reminders follow the new dates.'); draw();
      };
      if ($('bf-del')) $('bf-del').onclick = () => { const L = bills().slice(); L.splice(edit.i, 1); edit = null; saveList('bills', L, 'Bill removed'); draw(); };
    }
    B.querySelectorAll('[data-addsv]').forEach(b => b.onclick = e => { e.stopPropagation(); const id = b.dataset.addsv, g = allGoals().find(x => x.id === id); if (!g) return;
      K().dialog('<h3>Add to ' + esc(g.name) + '</h3><p>How much did you set aside for it?</p><div class="fx-form"><input id="as-a" inputmode="decimal" placeholder="KES"></div><div class="btns"><button class="btn red" id="as-y">Add</button><button class="btn ghost" id="as-n">Cancel</button></div>', c => {
        $('as-n').onclick = c; setTimeout(() => $('as-a').focus(), 50);
        $('as-y').onclick = () => { const a = +String($('as-a').value).replace(/,/g, ''); if (!(a > 0)) return; c(); const L = allGoals().map(x => x.id === id ? Object.assign({}, x, { saved: (+x.saved || 0) + a }) : x); saveList('goals', L, 'Added ' + kes(a) + ' to ' + g.name + '. Nice one.'); setTimeout(() => { writeSnap(true); draw(); }, 50); };
      }); });
    B.querySelectorAll('[data-gi]').forEach(b => b.onclick = () => { const g = goals()[+b.dataset.gi], i = allGoals().findIndex(x => x.id === g.id); edit = { kind: 'goal', i, v: Object.assign({}, g) }; draw(); });
    if ($('mp-addg')) $('mp-addg').onclick = () => { edit = { kind: 'goal', i: -1, v: { id: 'g' + Date.now().toString(36), name: '', target: '', due: addM(ymNow(), 12), acct: '', by: S().who, who: S().who } }; draw(); };
    if ($('gf-ok')) {
      $('gf-x').onclick = () => { edit = null; draw(); };
      $('gf-ok').onclick = () => {
        const v = Object.assign({}, edit.v, { name: $('gf-n').value.trim() || 'Goal', target: +String($('gf-t').value).replace(/,/g, '') || 0, due: $('gf-b').value || addM(ymNow(), 12), acct: $('gf-a').value, who: $('gf-w').value, saved: +String($('gf-s').value).replace(/,/g, '') || 0 });
        if (/^\d{4}-\d{2}$/.test(v.by || '')) v.by = S().who;   // an older format stored the month in 'by'
        if (!v.by) v.by = S().who;
        if (!v.target) return K().toast('Add a target amount');
        const i = edit.i, commit = (msg) => { const L = allGoals().slice(); if (i >= 0) { const at = L.findIndex(x => x.id === v.id); L[at >= 0 ? at : i] = v; } else L.push(v); edit = null; saveList('goals', L, msg); writeSnap(true); draw(); };
        if (i < 0) {   // a new goal: start the pace clock and celebrate
          v.start = today(); commit('Goal set! ' + (v.who === 'both' ? 'You both' : name(v.who)) + ' will get a cheer 5 times a day.');
          setTimeout(() => { const card = $('mp-body').querySelector('[data-gid="' + CSS.escape(v.id) + '"]'); if (card) { card.scrollIntoView({ block: 'center', behavior: 'smooth' }); confetti(card); } }, 650);
          return;
        }
        const o = allGoals().find(x => x.id === v.id) || allGoals()[i], ch = goalChanges(o, v);
        if (!ch.length) { edit = null; draw(); return K().toast('No changes to ' + o.name); }
        const so = goalStatus(o), sn = goalStatus(v), mo = MS.filter(([m]) => so.pct >= m).length, mn = MS.filter(([m]) => sn.pct >= m).length;
        K().dialog('<h3>Change this goal?</h3><p>Are you sure? Changing <b>' + esc(o.name) + '</b> changes the progress you have built on it so far.</p>'
          + '<table class="gchg">' + ch.map(([k, a, b]) => '<tr><td>' + k + '</td><td>' + a + ' → ' + b + '</td></tr>').join('') + '</table>'
          + '<p>Progress now: <b>' + Math.floor(so.pct) + '%</b> with ' + mo + ' of 4 milestones. After the change: <b>' + Math.floor(sn.pct) + '%</b> with ' + mn + ' of 4.</p><p>Your pace is measured again from today, and the milestone celebrations start over.</p>'
          + '<div class="btns"><button class="btn red" id="gc-y">Yes, change it</button><button class="btn ghost" id="gc-n">Keep it as it is</button></div>', c => {
          $('gc-n').onclick = c;
          $('gc-y').onclick = () => { c(); v.start = today(); const seen = LS.get('kibubu-goalms', {}) || {}; delete seen[v.id]; LS.set('kibubu-goalms', seen); commit('Goal updated. Fresh start, same dream.'); };
        });
      };
      if ($('gf-del')) $('gf-del').onclick = () => {
        const o = allGoals()[edit.i]; if (!o) return; const so = goalStatus(o), mo = MS.filter(([m]) => so.pct >= m).length, manual = !o.acct && o.who;
        K().dialog('<h3>Delete this goal?</h3><p>Are you sure? Deleting <b>' + esc(o.name) + '</b> loses the progress you have built on it: <b>' + Math.floor(so.pct) + '%</b> of the way, ' + mo + ' of 4 milestones and its pace. Its reminders stop.</p><p>' + (manual ? 'The ' + kes(so.cur) + ' you recorded by hand for this goal is lost with it.' : 'The money itself stays in your accounts. Only this goal and its progress go.') + ' This cannot be undone.</p>'
          + '<div class="btns"><button class="btn red" id="gd-n">Keep my goal</button><button class="btn ghost" id="gd-y">Yes, delete it</button></div>', c => {
          $('gd-n').onclick = c;
          $('gd-y').onclick = () => { c(); const L = allGoals().filter(x => x.id !== o.id); edit = null; saveList('goals', L, o.name + ' deleted'); draw(); };
        });
      };
    }
    B.querySelectorAll('[data-rk]').forEach(b => b.onclick = () => { if (b.dataset.rk === rp.kind) return; const d = PER.indexOf(b.dataset.rk) - PER.indexOf(rp.kind); morph(() => { rp = { kind: b.dataset.rk, ref: null }; showAll = false; draw(); }, d); });
    const mv = n => morph(() => { const Pd = shift(periodOf(rp.kind, rp.ref || today()), n); rp = { kind: rp.kind, ref: Pd.from > today() ? today() : Pd.from }; showAll = false; draw(); }, n);
    if ($('rp-prev')) $('rp-prev').onclick = () => mv(-1);
    if ($('rp-next')) $('rp-next').onclick = () => mv(1);
    if ($('mp-more')) $('mp-more').onclick = () => { showAll = true; const y = B.scrollTop; draw(); B.scrollTop = y; };
    const big = B.querySelector('.rpbig[data-v]'); if (big && !matchMedia('(prefers-reduced-motion: reduce)').matches) { const to = +big.dataset.v, t0 = performance.now(); const step = t => { const k = Math.min(1, (t - t0) / 700), e = 1 - Math.pow(1 - k, 3); big.textContent = kes(Math.round(to * e)); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); }
    if ($('rp-pdf')) $('rp-pdf').onclick = () => curX && savePdf(curX);
    if ($('rp-backfill')) $('rp-backfill').onclick = () => backfill(periodOf(rp.kind, rp.ref || today()).from.slice(0, 7));
    B.querySelectorAll('[data-recbill]').forEach(x => x.onclick = () => { const b = bills().find(y => y.id === x.dataset.recbill); if (!b) return; close(); K().openNew({ type: 'Expenses', cat: b.cat, amt: String(Math.round(+x.dataset.amt || 0)), d: x.dataset.due, note: b.name + ' (recorded later)', acct: '' }); });
  }
  addEventListener('keydown', e => { if (e.key === 'Escape' && !P.hidden) close(); });
  window.KM = { parseRentBill, rentBillSplit, applyRentBill, splitFor, rentWater, writeSnap, allGoals, ownerOf, dueOf, analyse, periodOf, analysisPdf, wbRows, open, close, isOpen: () => !P.hidden, bills, billStatus, billCatFor, cycle, goals, goalStatus, parseFuliza, applyFuliza, fzState, checkBudget, report, reportPdf: X => analysisPdf(X) };
})();
