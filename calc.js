/* Kibubu calculators (Kibubu 26)
   - Basic calculator (no eval: a small parser), with "Log this amount"
   - Growth scenarios: Compound, Simple interest, Retirement, Loan, Savings goal
     Each runs up to 3 scenarios side by side (A, B, C) with an overlaid chart.
   Saved per person in the synced setting calc:<who>.  Exposed as window.KC. */
(() => {
  'use strict';
  const K = window.K; if (!K) return;
  const $ = id => document.getElementById(id), esc = K.esc, S = () => K.S;
  const n0 = v => { const x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(x) ? x : 0; };
  const kes = v => 'KES ' + Math.round(v).toLocaleString('en-KE');
  const short = v => { const a = Math.abs(v); return (v < 0 ? '−' : '') + (a >= 1e9 ? (a / 1e9).toFixed(a >= 1e10 ? 0 : 1) + 'B' : a >= 1e6 ? (a / 1e6).toFixed(a >= 1e7 ? 0 : 1) + 'M' : a >= 1e3 ? Math.round(a / 1e3) + 'K' : Math.round(a)); };
  const COLORS = ['var(--red)', 'var(--ink)', 'var(--mute)'];

  /* ------------------------------------------------------------------ styles */
  const css = document.createElement('style');
  css.textContent = `
  #calcp{position:fixed;inset:0;z-index:56;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
  #calcp[hidden]{display:none}
  #calcp header{display:flex;align-items:center;gap:10px;padding:14px 16px 8px}
  #calcp header b{font:800 26px/1 var(--fh);flex:1;letter-spacing:-.01em}
  #calcp header button{width:40px;height:40px;border-radius:50%;background:var(--card);font-size:18px;color:var(--ink)}
  .ctabs{display:flex;gap:8px;overflow-x:auto;padding:4px 16px 10px;scrollbar-width:none;flex:none}.ctabs::-webkit-scrollbar{display:none}
  .ctabs button{flex:none;min-height:38px;padding:0 14px;border-radius:999px;background:var(--card);color:var(--ink);font-weight:600;font-size:14px;box-shadow:inset 0 0 0 1px var(--line)}
  .ctabs button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}
  .cbody{flex:1;overflow-y:auto;padding:4px 16px 28px;overscroll-behavior:contain}
  /* basic */
  .cb{display:flex;flex-direction:column;height:100%;max-width:520px;margin:0 auto}
  .cb-disp{flex:1;min-height:120px;display:flex;flex-direction:column;justify-content:flex-end;align-items:flex-end;gap:6px;padding:8px 6px 14px;overflow:hidden}
  .cb-hist{color:var(--mute);font-size:14px;text-align:right;max-height:72px;overflow:hidden;line-height:1.5}
  .cb-expr{font:500 24px/1.2 var(--fb);color:var(--mute);word-break:break-all;text-align:right;min-height:30px}
  .cb-res{font:600 clamp(40px,12vw,60px)/1 var(--fh);letter-spacing:-.02em;font-variant-numeric:tabular-nums;word-break:break-all;text-align:right}
  .cb-keys{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:clamp(52px,8.4dvh,68px);gap:10px;flex:none}
  .cb-keys button{border-radius:18px;background:var(--card);color:var(--ink);font:500 26px/1 var(--fb);box-shadow:inset 0 0 0 1px var(--line)}
  .cb-keys button.op{background:color-mix(in srgb,var(--red) 14%,var(--card));color:var(--red);font-weight:700}
  .cb-keys button.eq{background:var(--red);color:var(--on-acc,#111);box-shadow:none}
  .cb-keys button.fn{color:var(--mute);font-size:20px;font-weight:600}
  .cb-keys button:active{transform:scale(.96)}
  .cb-act{display:flex;gap:10px;margin:12px 0 4px;flex:none}.cb-act button{flex:1;min-height:44px;border-radius:12px;font-weight:600;background:transparent;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
  /* scenarios */
  .cs-intro{color:var(--mute);font-size:14px;line-height:1.45;margin:0 0 12px}
  .cs-scs{display:grid;gap:12px}
  .cs-card{background:var(--card);border-radius:18px;padding:14px;box-shadow:inset 0 0 0 1px var(--line)}
  .cs-card h4{display:flex;align-items:center;gap:8px;margin:0 0 10px;font-size:15px}
  .cs-card h4 i{width:12px;height:12px;border-radius:50%;flex:none}
  .cs-card h4 input{flex:1;min-width:0;border:0;background:transparent;font:700 15px/1.2 var(--fb);color:var(--ink);padding:4px 0}
  .cs-card h4 button{min-height:32px;padding:0 10px;border-radius:999px;font-size:12.5px;font-weight:600;color:var(--mute);box-shadow:inset 0 0 0 1px var(--line)}
  .cs-f{display:grid;grid-template-columns:1fr 1fr;gap:10px}
  .cs-f label{display:grid;gap:4px;font-size:12px;color:var(--mute);font-weight:600;min-width:0}
  .cs-f label.w{grid-column:span 2}
  .cs-f input,.cs-f select{width:100%;box-sizing:border-box;min-height:44px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 16px/1 var(--fb);padding:0 10px;font-variant-numeric:tabular-nums}
  .cs-f small{font-weight:500;color:var(--mute);font-size:11.5px;line-height:1.3}
  .cs-add{display:flex;gap:10px;margin:12px 0}.cs-add button{flex:1;min-height:44px;border-radius:12px;font-weight:600;box-shadow:inset 0 0 0 1px var(--line);color:var(--ink)}
  .cs-res{background:var(--card);border-radius:18px;padding:16px;margin-top:4px;box-shadow:inset 0 0 0 1px var(--line)}
  .cs-res h3{margin:0 0 10px;font:700 18px/1.2 var(--fh)}
  .cs-big{display:grid;gap:10px;margin-bottom:12px}
  .cs-big div{display:grid;grid-template-columns:auto 1fr;column-gap:10px;row-gap:2px;align-items:center}
  .cs-big span{grid-column:2}
  .cs-big i{width:10px;height:10px;border-radius:50%}
  .cs-big b{white-space:nowrap;font:600 clamp(24px,7vw,32px)/1 var(--fh);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
  .cs-big span{color:var(--mute);font-size:13px}
  .cs-tbl{width:100%;border-collapse:collapse;font-size:13.5px;font-variant-numeric:tabular-nums}
  .cs-tbl th{text-align:right;color:var(--mute);font-weight:600;font-size:12px;padding:6px 4px;border-bottom:1px solid var(--line)}
  .cs-tbl th:first-child,.cs-tbl td:first-child{text-align:left}
  .cs-tbl td{text-align:right;padding:8px 4px;border-bottom:1px solid var(--line)}
  .cs-chart{margin:8px 0 4px;touch-action:pan-y}
  .cs-chart svg{width:100%;height:auto;display:block;overflow:visible}
  .cs-read{min-height:20px;font-size:13px;color:var(--mute);margin:2px 0 8px;font-variant-numeric:tabular-nums}
  .cs-note{font-size:12px;color:var(--mute);line-height:1.45;margin:12px 0 0}
  .cs-yy summary{cursor:pointer;font-weight:600;font-size:14px;margin:12px 0 6px;color:var(--ink)}
  .cs-pre{min-height:40px;padding:0 12px;border-radius:999px;font-size:13px;font-weight:600;color:var(--red);box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--red) 40%,transparent)}
  `;
  document.head.appendChild(css);

  /* ------------------------------------------------------------------ panel */
  const TABS = [['basic', 'Calculator'], ['grow', 'Compound growth'], ['retire', 'Retirement'], ['simple', 'Simple interest'], ['loan', 'Loan'], ['goal', 'Savings goal']];
  const P = document.createElement('div'); P.id = 'calcp'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Calculators');
  P.innerHTML = '<header><b>Calculators</b><button id="calc-x" aria-label="Close">✕</button></header><div class="ctabs" id="calc-tabs" role="tablist"></div><div class="cbody" id="calc-body"></div>';
  document.body.appendChild(P);
  let tab = 'basic';
  $('calc-x').onclick = () => { P.hidden = true; };
  $('calc-tabs').addEventListener('click', e => { const b = e.target.closest('[data-ct]'); if (b) { tab = b.dataset.ct; draw(); } });
  function drawTabs() { $('calc-tabs').innerHTML = TABS.map(t => '<button role="tab" data-ct="' + t[0] + '" aria-pressed="' + (t[0] === tab) + '">' + t[1] + '</button>').join(''); const on = $('calc-tabs').querySelector('[aria-pressed=true]'); if (on) on.scrollIntoView({ inline: 'nearest', block: 'nearest' }); }
  function draw() { drawTabs(); if (tab === 'basic') drawBasic(); else drawScen(); }
  function open(t) { if (t && TABS.some(x => x[0] === t)) tab = t; load(); P.hidden = false; draw(); }

  /* ------------------------------------------------------------------ basic calculator */
  let expr = '', hist = [], justEq = false;
  // tokenise and evaluate without eval(); supports + − × ÷, %, decimals, unary minus
  function evaluate(src) {
    const s = src.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');
    const tok = []; let i = 0, neg = false;
    while (i < s.length) {
      const c = s[i];
      if (/[\d.]/.test(c)) { let j = i; while (j < s.length && /[\d.]/.test(s[j])) j++; let v = parseFloat(s.slice(i, j)); if (!isFinite(v)) throw 0; if (neg) { v = -v; neg = false; } tok.push({ n: v }); i = j; continue; }
      if (c === '%') { const t = tok[tok.length - 1]; if (!t || t.n === undefined) throw 0; t.pct = true; i++; continue; }
      if ('+-*/'.includes(c)) { const prev = tok[tok.length - 1]; if (c === '-' && (!prev || prev.op)) { neg = !neg; i++; continue; } if (!prev || prev.op) throw 0; tok.push({ op: c }); i++; continue; }
      throw 0;
    }
    if (!tok.length) return 0;
    // first pass × ÷ (percent = /100), second pass + − (a ± b% = a ± a·b/100)
    const val = t => t.pct ? t.n / 100 : t.n;
    let a = [];
    for (let k = 0; k < tok.length; k++) {
      const t = tok[k];
      if (t.op === '*' || t.op === '/') { const L = a.pop(), R = tok[++k]; if (!L || !R || R.op) throw 0; const r = t.op === '*' ? val(L) * val(R) : val(L) / val(R); a.push({ n: r }); }
      else a.push(t);
    }
    if (a[a.length - 1] && a[a.length - 1].op) a.pop();
    let acc = val(a[0]);
    for (let k = 1; k < a.length; k += 2) { const op = a[k].op, R = a[k + 1]; if (!R) break; const r = R.pct ? acc * R.n / 100 : R.n; acc = op === '+' ? acc + r : acc - r; }
    if (!isFinite(acc)) throw 0;
    return Math.round(acc * 1e10) / 1e10;
  }
  const fmtNum = v => { const neg = v < 0, a = Math.abs(v); const [i, d] = String(+a.toPrecision(12)).split('.'); return (neg ? '−' : '') + (+i).toLocaleString('en-KE') + (d ? '.' + d.slice(0, 8) : ''); };
  const pretty = e => e.replace(/\d+(\.\d*)?/g, m => { const [i, d] = m.split('.'); return (+i).toLocaleString('en-KE') + (m.includes('.') ? '.' + (d || '') : ''); });
  function live() { try { return expr ? evaluate(expr) : 0; } catch (e) { return null; } }
  function drawBasic() {
    const r = live();
    $('calc-body').innerHTML = '<div class="cb"><div class="cb-disp"><div class="cb-hist" id="cb-hist">' + hist.slice(-3).map(h => esc(h)).join('<br>') + '</div><div class="cb-expr" id="cb-expr">' + esc(pretty(expr) || '') + '</div><div class="cb-res" id="cb-res">' + (r === null ? '…' : fmtNum(r)) + '</div></div>'
      + '<div class="cb-keys" id="cb-keys">' + ['AC:fn', '⌫:fn', '%:fn', '÷:op', '7', '8', '9', '×:op', '4', '5', '6', '−:op', '1', '2', '3', '+:op', '±:fn', '0', '.', '=:eq'].map(k => { const [v, c] = k.split(':'); return '<button data-k="' + v + '"' + (c ? ' class="' + c + '"' : '') + ' aria-label="' + ({ '⌫': 'Delete', 'AC': 'Clear', '±': 'Plus or minus', '−': 'Minus', '×': 'Times', '÷': 'Divide by' }[v] || v) + '">' + v + '</button>'; }).join('') + '</div>'
      + '<div class="cb-act"><button id="cb-log">Log this amount</button><button id="cb-copy">Copy</button></div></div>';
    $('cb-keys').onclick = e => { const b = e.target.closest('[data-k]'); if (b) press(b.dataset.k); };
    $('cb-log').onclick = () => { const v = live(); if (!v || v <= 0) return K.toast('Work out a positive amount first'); P.hidden = true; K.openNew({ amt: String(Math.round(v)) }); };
    $('cb-copy').onclick = async () => { const v = live(); try { await navigator.clipboard.writeText(String(v)); K.toast('Copied'); } catch (e) { K.toast('Could not copy'); } };
  }
  function press(k) {
    const ops = '+−×÷';
    if (justEq && (/^[\d.]$/.test(k) || k === '00')) expr = '';
    justEq = false;
    const last = expr.slice(-1);
    if (k === 'AC') expr = '';
    else if (k === '⌫') expr = expr.slice(0, -1);
    else if (k === '=') { const r = live(); if (r === null || !expr) return K.toast('Check the sum'); hist.push(pretty(expr) + ' = ' + fmtNum(r)); hist = hist.slice(-20); expr = String(r).replace('-', '−'); justEq = true; }
    else if (k === '±') { const m = expr.match(/(^|[+−×÷])(−?)([\d.]+%?)$/); if (m) { const pre = expr.slice(0, expr.length - m[2].length - m[3].length); expr = pre + (m[2] ? '' : '−') + m[3]; } else if (!expr) expr = '−'; }
    else if (ops.includes(k)) { if (!expr && k !== '−') return; if (k === '−' && '×÷'.includes(last)) expr += k; else if (ops.includes(last)) expr = expr.replace(/[+−×÷]+$/, '') + k; else expr += k; }
    else if (k === '%') { if (/[\d.]$/.test(expr)) expr += '%'; }
    else if (k === '.') { const m = expr.match(/[\d.]*$/)[0]; if (!m.includes('.')) expr += (m ? '' : '0') + '.'; }
    else { if (last === '%') expr += '×'; expr += k; }
    if (expr.length > 60) expr = expr.slice(0, 60);
    const r = live();
    $('cb-expr').textContent = pretty(expr); $('cb-res').textContent = r === null ? '…' : fmtNum(r);
    $('cb-hist').innerHTML = hist.slice(-3).map(h => esc(h)).join('<br>');
  }

  /* ------------------------------------------------------------------ scenario models */
  const FIELDS = {
    grow: [['start', 'Starting amount (KES)', 100000], ['monthly', 'Added every month (KES)', 10000], ['rate', 'Yearly return %', 10], ['years', 'Years', 10], ['step', 'Raise the monthly amount each year by %', 0, 'Grow your saving with your income'], ['tax', 'Tax on returns %', 0, 'Kenyan money market funds and fixed deposits: 15% withholding tax'], ['freq', 'Compounding', 12, null, [[12, 'Monthly'], [4, 'Quarterly'], [1, 'Yearly'], [365, 'Daily']]]],
    retire: [['age', 'Your age now', 30], ['retAge', 'Retire at age', 60], ['until', 'Plan income until age', 85], ['start', 'Saved so far (KES)', 200000], ['monthly', 'Saving every month (KES)', 15000], ['step', 'Raise saving each year by %', 5], ['rate', 'Return before retiring %', 10], ['rate2', 'Return after retiring %', 7], ['infl', 'Inflation %', 5, 'Kenya has averaged roughly 5–7% a year'], ['want', 'Income you want each month, in today\'s shillings', 100000, 'Kibubu works out the saving needed for this']],
    simple: [['start', 'Amount (KES)', 100000], ['rate', 'Yearly interest %', 12], ['years', 'Years', 5], ['tax', 'Tax on interest %', 0, '15% withholding tax applies to most Kenyan interest income']],
    loan: [['amt', 'Loan amount (KES)', 500000], ['rate', 'Yearly interest %', 14], ['years', 'Years', 3], ['kind', 'Interest type', 'reducing', 'Many Kenyan lenders quote flat rates, which cost more', [['reducing', 'Reducing balance'], ['flat', 'Flat rate']]], ['fees', 'Upfront fees (KES)', 0]],
    goal: [['target', 'Target amount (KES)', 1000000], ['years', 'Years to reach it', 3], ['start', 'Saved so far (KES)', 50000], ['rate', 'Yearly return %', 10], ['tax', 'Tax on returns %', 0]]
  };
  const INTRO = {
    grow: 'See how money grows when returns earn returns. Add up to three scenarios to compare rates, amounts or timelines.',
    retire: 'Estimate your retirement pot, the monthly income it can pay you, and the saving needed for the income you want. Everything is shown in today\'s shillings.',
    simple: 'Interest on the original amount only, as in many fixed deposits and bonds. Compare it with Compound growth.',
    loan: 'Monthly payment, total interest and the true cost of a loan. Compare a reducing-balance loan with a flat-rate one.',
    goal: 'How much to put away each month to reach a target by a date.'
  };
  let store = {};
  const fresh = t => { const o = { name: 'Scenario A' }; FIELDS[t].forEach(f => o[f[0]] = f[2]); return o; };
  function load() {
    const x = ((S().set || {})['calc:' + S().who] || {}).v;
    store = x && typeof x === 'object' ? JSON.parse(JSON.stringify(x)) : {};
    Object.keys(FIELDS).forEach(t => { if (!Array.isArray(store[t]) || !store[t].length) store[t] = [fresh(t)]; });
  }
  let saveT = null;
  const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { K.setSetting('calc:' + S().who, store); } catch (e) {} }, 900); };

  const mRate = (annual, tax, freq) => { const r = annual / 100 * (1 - (tax || 0) / 100), f = freq || 12; return Math.pow(1 + r / f, f / 12) - 1; };
  // month-by-month growth; returns yearly points
  function grow(start, monthly, annual, years, step, tax, freq) {
    const m = mRate(annual, tax, freq), pts = [{ y: 0, v: start, c: start }]; let v = start, c = start, add = monthly;
    for (let mo = 1; mo <= Math.round(years * 12); mo++) { v = v * (1 + m) + add; c += add; if (mo % 12 === 0) { pts.push({ y: mo / 12, v, c }); add *= 1 + (step || 0) / 100; } }
    if (Math.round(years * 12) % 12) pts.push({ y: years, v, c });
    return pts;
  }
  const MODELS = {
    grow(s) {
      const pts = grow(n0(s.start), n0(s.monthly), n0(s.rate), Math.min(60, Math.max(0, n0(s.years))), n0(s.step), n0(s.tax), n0(s.freq));
      const end = pts[pts.length - 1];
      return { pts, series: pts.map(p => [p.y, p.v]), base: pts.map(p => [p.y, p.c]), head: end.v, sub: 'after ' + n0(s.years) + ' years',
        rows: [['Final value', kes(end.v)], ['You put in', kes(end.c)], ['Growth earned', kes(end.v - end.c)], ['Growth share', end.v ? Math.round((end.v - end.c) / end.v * 100) + '%' : '—']],
        table: pts.map(p => [p.y, p.c, p.v]), tableHead: ['Year', 'Put in', 'Value'] };
    },
    simple(s) {
      const P0 = n0(s.start), r = n0(s.rate) / 100 * (1 - n0(s.tax) / 100), Y = Math.min(60, Math.max(0, n0(s.years)));
      const pts = []; for (let y = 0; y <= Math.ceil(Y); y++) { const yy = Math.min(y, Y); pts.push([yy, P0 * (1 + r * yy)]); }
      const end = P0 * (1 + r * Y), comp = P0 * Math.pow(1 + r, Y);
      return { series: pts, head: end, sub: 'after ' + Y + ' years', rows: [['Final value', kes(end)], ['Interest earned', kes(end - P0)], ['Interest a year', kes(P0 * r)], ['Compounded yearly instead', kes(comp)]],
        table: pts.map(p => [p[0], P0 * r * p[0], p[1]]), tableHead: ['Year', 'Interest', 'Value'] };
    },
    retire(s) {
      const age = n0(s.age), ra = Math.max(age + 1, n0(s.retAge)), un = Math.max(ra + 1, n0(s.until)), infl = n0(s.infl) / 100;
      const yrsIn = ra - age, yrsOut = un - ra;
      const acc = grow(n0(s.start), n0(s.monthly), n0(s.rate), yrsIn, n0(s.step), 0, 12);
      const pot = acc[acc.length - 1].v, defl = Math.pow(1 + infl, yrsIn);
      const q = Math.pow(1 + n0(s.rate2) / 100, 1 / 12) / Math.pow(1 + infl, 1 / 12) - 1, N = yrsOut * 12;
      const pmtAtRet = q === 0 ? pot / N : pot * q / (1 - Math.pow(1 + q, -N));   // grows with inflation
      const incToday = pmtAtRet / defl;
      // drawdown path (nominal)
      const series = acc.map(p => [age + p.y, p.v]); let bal = pot, pay = pmtAtRet, mr = Math.pow(1 + n0(s.rate2) / 100, 1 / 12) - 1, mi = Math.pow(1 + infl, 1 / 12) - 1;
      for (let mo = 1; mo <= N; mo++) { bal = bal * (1 + mr) - pay; pay *= 1 + mi; if (mo % 12 === 0) series.push([ra + mo / 12, Math.max(0, bal)]); }
      // saving needed for the wanted income
      const want = n0(s.want), needPot = want > 0 ? want * defl * (q === 0 ? N : (1 - Math.pow(1 + q, -N)) / q) : 0;
      let need = null;
      if (want > 0) { let lo = 0, hi = 1e8; for (let it = 0; it < 60; it++) { const mid = (lo + hi) / 2, g = grow(n0(s.start), mid, n0(s.rate), yrsIn, n0(s.step), 0, 12); if (g[g.length - 1].v >= needPot) hi = mid; else lo = mid; } need = hi; }
      return { series, head: incToday, headLabel: 'a month in retirement, in today\'s shillings', sub: 'from age ' + ra + ' to ' + un,
        rows: [['Pot at ' + ra, kes(pot)], ['Pot in today\'s shillings', kes(pot / defl)], ['Monthly income at ' + ra + ' (rises with inflation)', kes(pmtAtRet)], ['Same income in today\'s shillings', kes(incToday)]]
          .concat(want > 0 ? [['For ' + kes(want) + ' a month you need a pot of', kes(needPot)], ['…which means saving every month', need >= 1e8 ? 'More than 100M' : kes(need) + (n0(s.step) ? ' (rising ' + n0(s.step) + '% a year)' : '')]] : []),
        table: series.filter((p, i) => i % 5 === 0 || p[0] === ra).map(p => [p[0], p[1] / Math.pow(1 + infl, p[0] - age), p[1]]), tableHead: ['Age', 'Today\'s KES', 'Pot'], xLabel: 'age', retAt: ra };
    },
    loan(s) {
      const L = n0(s.amt), R = n0(s.rate) / 100, Y = Math.max(1 / 12, n0(s.years)), n = Math.round(Y * 12), fees = n0(s.fees);
      let pay, totalInt, series = [];
      if (s.kind === 'flat') { totalInt = L * R * Y; pay = (L + totalInt) / n; for (let y = 0; y <= Math.ceil(Y); y++) series.push([Math.min(y, Y), Math.max(0, (L + totalInt) - pay * Math.min(y, Y) * 12)]); }
      else { const r = R / 12; pay = r === 0 ? L / n : L * r / (1 - Math.pow(1 + r, -n)); totalInt = pay * n - L; let b = L; series.push([0, L]); for (let mo = 1; mo <= n; mo++) { b = b * (1 + r) - pay; if (mo % 12 === 0 || mo === n) series.push([mo / 12, Math.max(0, b)]); } }
      // effective yearly rate (true cost incl. fees): solve IRR monthly
      let lo = 0, hi = 1; for (let it = 0; it < 80; it++) { const mid = (lo + hi) / 2, pv = mid === 0 ? pay * n : pay * (1 - Math.pow(1 + mid, -n)) / mid; if (pv > L - fees) lo = mid; else hi = mid; }
      const apr = (Math.pow(1 + lo, 12) - 1) * 100;
      return { series, head: pay, headLabel: 'a month for ' + n + ' months', sub: s.kind === 'flat' ? 'flat rate' : 'reducing balance',
        rows: [['Monthly payment', kes(pay)], ['Total interest', kes(totalInt)], ['Total you repay', kes(pay * n + fees)], ['True yearly cost (with fees)', apr.toFixed(1) + '%']],
        table: series.map(p => [p[0], 0, p[1]]), tableHead: ['Year', '', 'Still owed'], owed: true };
    },
    goal(s) {
      const T = n0(s.target), Y = Math.max(1 / 12, n0(s.years)), n = Math.round(Y * 12), m = mRate(n0(s.rate), n0(s.tax), 12), S0 = n0(s.start);
      const fvS = S0 * Math.pow(1 + m, n), need = Math.max(0, m === 0 ? (T - fvS) / n : (T - fvS) * m / (Math.pow(1 + m, n) - 1));
      const pts = grow(S0, need, n0(s.rate), Y, 0, n0(s.tax), 12);
      return { series: pts.map(p => [p.y, p.v]), base: pts.map(p => [p.y, p.c]), head: need, headLabel: 'a month', sub: 'to reach ' + kes(T) + ' in ' + Y + (Y === 1 ? ' year' : ' years'),
        rows: [['Save every month', kes(need)], ['Total you put in', kes(S0 + need * n)], ['Returns do the rest', kes(Math.max(0, T - S0 - need * n))], ['Without any returns', kes(Math.max(0, (T - S0) / n)) + ' a month']],
        table: pts.map(p => [p.y, p.c, p.v]), tableHead: ['Year', 'Put in', 'Value'], target: T };
    }
  };

  /* ------------------------------------------------------------------ chart */
  function chart(results, opts) {
    const W = 340, H = 190, L = 38, B = 22, T = 10, R = 8;
    const all = results.flatMap(r => r.series.concat(r.base || []));
    if (!all.length) return '';
    const x0 = Math.min(...all.map(p => p[0])), x1 = Math.max(...all.map(p => p[0])) || 1, yMax = Math.max(1, ...all.map(p => p[1]), opts.target || 0) * 1.06;
    const X = x => L + (x - x0) / ((x1 - x0) || 1) * (W - L - R), Y = y => T + (1 - y / yMax) * (H - T - B);
    let g = '';
    for (let i = 0; i <= 4; i++) { const v = yMax * i / 4, y = Y(v); g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y.toFixed(1) + '" y2="' + y.toFixed(1) + '" stroke="var(--line)" stroke-width="1"/><text x="' + (L - 6) + '" y="' + (y + 3.5).toFixed(1) + '" text-anchor="end" font-size="9.5" fill="var(--mute)">' + short(v) + '</text>'; }
    const ticks = 5; for (let i = 0; i <= ticks; i++) { const xv = x0 + (x1 - x0) * i / ticks; g += '<text x="' + X(xv).toFixed(1) + '" y="' + (H - 6) + '" text-anchor="middle" font-size="9.5" fill="var(--mute)">' + Math.round(xv) + '</text>'; }
    if (opts.target) g += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + Y(opts.target).toFixed(1) + '" y2="' + Y(opts.target).toFixed(1) + '" stroke="var(--red)" stroke-dasharray="4 4" stroke-width="1.2" opacity=".7"/>';
    if (opts.retAt) g += '<line x1="' + X(opts.retAt).toFixed(1) + '" x2="' + X(opts.retAt).toFixed(1) + '" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--mute)" stroke-dasharray="3 4"/>';
    const path = s => s.map((p, i) => (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join('');
    results.forEach((r, i) => {
      if (i === 0) g += '<path d="' + path(r.series) + 'L' + X(r.series[r.series.length - 1][0]).toFixed(1) + ' ' + Y(0).toFixed(1) + 'L' + X(r.series[0][0]).toFixed(1) + ' ' + Y(0).toFixed(1) + 'Z" fill="var(--red)" opacity=".10"/>';
      if (r.base && i === 0) g += '<path d="' + path(r.base) + '" fill="none" stroke="var(--mute)" stroke-width="1.4" stroke-dasharray="4 3"/>';
      g += '<path class="csl" d="' + path(r.series) + '" fill="none" stroke="' + COLORS[i] + '" stroke-width="' + (i ? 2 : 2.6) + '" stroke-linecap="round" stroke-linejoin="round" pathLength="1"/>';
    });
    g += '<line id="cs-cur" x1="0" x2="0" y1="' + T + '" y2="' + (H - B) + '" stroke="var(--ink)" stroke-width="1" opacity="0"/>';
    return '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Chart of the scenarios" data-x0="' + x0 + '" data-x1="' + x1 + '" data-l="' + L + '" data-w="' + (W - L - R) + '">' + g + '</svg>';
  }

  /* ------------------------------------------------------------------ scenario screen */
  function field(t, s, i, f) {
    const [k, label, , hint, opts] = f, v = s[k];
    const inp = opts ? '<select data-i="' + i + '" data-k="' + k + '">' + opts.map(o => '<option value="' + o[0] + '"' + (String(o[0]) === String(v) ? ' selected' : '') + '>' + o[1] + '</option>').join('') + '</select>'
      : '<input data-i="' + i + '" data-k="' + k + '" inputmode="decimal" value="' + esc(typeof v === 'number' && Math.abs(v) >= 1000 ? v.toLocaleString('en-KE') : String(v)) + '">';
    return '<label' + (hint || label.length > 26 ? ' class="w"' : '') + '>' + esc(label) + inp + (hint ? '<small>' + esc(hint) + '</small>' : '') + '</label>';
  }
  function drawScen() {
    const list = store[tab];
    $('calc-body').innerHTML = '<p class="cs-intro">' + INTRO[tab] + '</p>'
      + (tab === 'grow' || tab === 'retire' || tab === 'goal' ? '<p style="margin:-4px 0 12px"><button class="cs-pre" id="cs-mine">Use my Kibubu numbers</button></p>' : '')
      + '<div class="cs-scs">' + list.map((s, i) => '<div class="cs-card"><h4><i style="background:' + COLORS[i] + '"></i><input data-i="' + i + '" data-k="name" value="' + esc(s.name || 'Scenario ' + 'ABC'[i]) + '" aria-label="Scenario name">' + (list.length > 1 ? '<button data-rm="' + i + '">Remove</button>' : '') + '</h4><div class="cs-f">' + FIELDS[tab].map(f => field(tab, s, i, f)).join('') + '</div></div>').join('') + '</div>'
      + '<div class="cs-add">' + (list.length < 3 ? '<button id="cs-add">+ Compare another scenario</button>' : '') + '<button id="cs-reset">Reset</button></div>'
      + '<div class="cs-res" id="cs-res"></div>';
    $('calc-body').querySelectorAll('input[data-k],select[data-k]').forEach(el => {
      el.addEventListener('input', () => { const s = store[tab][+el.dataset.i]; s[el.dataset.k] = el.dataset.k === 'name' || el.tagName === 'SELECT' && isNaN(+el.value) ? el.value : n0(el.value); save(); results(); });
      el.addEventListener('change', () => { if (el.tagName === 'INPUT' && el.dataset.k !== 'name') { const v = n0(el.value); el.value = Math.abs(v) >= 1000 ? v.toLocaleString('en-KE') : String(v); } });
      el.addEventListener('focus', () => { if (el.tagName === 'INPUT' && el.dataset.k !== 'name') el.value = String(n0(el.value)); });
    });
    $('calc-body').querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { store[tab].splice(+b.dataset.rm, 1); save(); drawScen(); });
    if ($('cs-add')) $('cs-add').onclick = () => { const last = store[tab][store[tab].length - 1], c = JSON.parse(JSON.stringify(last)); c.name = 'Scenario ' + 'ABC'[store[tab].length]; if ('rate' in c) c.rate = n0(c.rate) + 2; store[tab].push(c); save(); drawScen(); K.toast('Copied with a 2% higher return. Change anything to compare.'); };
    $('cs-reset').onclick = () => { store[tab] = [fresh(tab)]; save(); drawScen(); };
    if ($('cs-mine')) $('cs-mine').onclick = mine;
    results();
  }
  function results() {
    const list = store[tab], R = list.map(s => MODELS[tab](s)), A = R[0];
    const big = R.map((r, i) => '<div><i style="background:' + COLORS[i] + '"></i><b>' + kes(r.head) + '</b><span>' + esc(r.headLabel || '') + (R.length > 1 ? ' · ' + esc(list[i].name) : '') + ' · ' + esc(r.sub) + '</span></div>').join('');
    const cmp = R.length > 1
      ? '<table class="cs-tbl"><tr><th></th>' + list.map((s, i) => '<th style="color:' + COLORS[i] + '">' + esc(s.name) + '</th>').join('') + '</tr>' + A.rows.map((row, j) => '<tr><td>' + esc(row[0]) + '</td>' + R.map(r => '<td>' + esc((r.rows[j] || ['', '—'])[1]) + '</td>').join('') + '</tr>').join('') + '</table>'
      : '<table class="cs-tbl">' + A.rows.map(r => '<tr><td>' + esc(r[0]) + '</td><td>' + esc(r[1]) + '</td></tr>').join('') + '</table>';
    const yy = '<details class="cs-yy"><summary>' + (tab === 'retire' ? 'Age by age' : 'Year by year') + (R.length > 1 ? ' (' + esc(list[0].name) + ')' : '') + '</summary><table class="cs-tbl"><tr>' + A.tableHead.map(h => '<th>' + esc(h) + '</th>').join('') + '</tr>' + A.table.map(r => '<tr><td>' + (Math.round(r[0] * 10) / 10) + '</td><td>' + (A.owed ? '' : kes(r[1])) + '</td><td>' + kes(r[2]) + '</td></tr>').join('') + '</table></details>';
    $('cs-res').innerHTML = '<h3>Results</h3><div class="cs-big">' + big + '</div><div class="cs-chart" id="cs-chart">' + chart(R, { target: A.target, retAt: A.retAt }) + '</div><div class="cs-read" id="cs-read">' + (A.base ? 'Dashed line: what you put in. Shaded: ' + esc(list[0].name) + '.' : 'Tap the chart to read any year.') + '</div>' + cmp + yy
      + '<p class="cs-note">Projections assume steady returns and are for planning only, not financial advice. Real returns go up and down.</p>';
    const svg = $('cs-chart').querySelector('svg');
    if (svg) {
      svg.querySelectorAll('.csl').forEach((p, i) => { p.style.strokeDasharray = '1'; p.style.strokeDashoffset = '1'; p.animate([{ strokeDashoffset: 1 }, { strokeDashoffset: 0 }], { duration: 900 + i * 150, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); });
      const readAt = ev => {
        const rect = svg.getBoundingClientRect(), vx = (ev.clientX - rect.left) / rect.width * 340, l = +svg.dataset.l, w = +svg.dataset.w, x0 = +svg.dataset.x0, x1 = +svg.dataset.x1;
        const xv = x0 + Math.min(1, Math.max(0, (vx - l) / w)) * (x1 - x0);
        const vals = R.map((r, i) => { const p = r.series.reduce((a, b) => Math.abs(b[0] - xv) < Math.abs(a[0] - xv) ? b : a); return { i, p }; });
        const at = vals[0].p[0], cur = svg.querySelector('#cs-cur'); cur.setAttribute('x1', l + (at - x0) / ((x1 - x0) || 1) * w); cur.setAttribute('x2', cur.getAttribute('x1')); cur.setAttribute('opacity', '.35');
        $('cs-read').innerHTML = (tab === 'retire' ? 'Age ' : 'Year ') + (Math.round(at * 10) / 10) + ': ' + vals.map(v => '<b style="color:' + COLORS[v.i] + '">' + short(v.p[1]) + '</b>' + (R.length > 1 ? ' ' + esc(list[v.i].name) : '')).join(' · ');
      };
      svg.addEventListener('pointerdown', readAt); svg.addEventListener('pointermove', e => { if (e.buttons || e.pointerType === 'touch') readAt(e); });
    }
  }
  /* fill the first scenario from real Kibubu numbers */
  function mine() {
    const today = K.todayStr(), saved = Object.values(K.savedBy('2000-01-01', today)).reduce((a, b) => a + b, 0);
    const now = new Date(), months = [1, 2, 3].map(k => { const d = new Date(now.getFullYear(), now.getMonth() - k, 1); return d.getFullYear() + '-' + K.pad2(d.getMonth() + 1); });
    const avgSave = months.map(ym => Object.values(K.agg(ym, 'Savings')).reduce((a, b) => a + b, 0)).reduce((a, b) => a + b, 0) / 3;
    const s = store[tab][0];
    s.start = Math.max(0, Math.round(saved));
    if (avgSave > 0) s.monthly = Math.round(avgSave);
    if (tab === 'goal') { /* keep target */ }
    save(); drawScen();
    K.toast('Filled in: ' + kes(s.start) + ' saved so far' + (avgSave > 0 ? ', ' + kes(avgSave) + ' a month (average of the last 3 months)' : ''));
  }

  window.KC = { open, _test: { evaluate, MODELS, FIELDS } };
})();
