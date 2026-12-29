/* Kibubu assistant: voice/typed commands, forecasts, questions about the family's money.
   Built-in answers run on the phone. Open-ended questions go to Google's Gemini (free tier)
   through the family Apps Script, which holds the key. Nothing is logged without a tap. */
(function () {
  'use strict';
  const K = window.K; if (!K) return;
  const $ = id => document.getElementById(id);
  const S = () => K.S, esc = K.esc, fmt = K.fmt;
  const money = a => (a < 0 ? '−' : '') + 'KES ' + fmt(Math.abs(Math.round(a)));
  const pad2 = n => String(n).padStart(2, '0');
  const ds = x => x.getFullYear() + '-' + pad2(x.getMonth() + 1) + '-' + pad2(x.getDate());
  const today = () => K.todayStr();
  const addDays = (d, n) => { const x = new Date(d + 'T12:00:00'); x.setDate(x.getDate() + n); return ds(x); };
  const ymOf = d => d.slice(0, 7);
  const prevYm = ym => { const [y, m] = ym.split('-').map(Number); return m === 1 ? (y - 1) + '-12' : y + '-' + pad2(m - 1); };
  const nice = d => new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const name = w => (K.PEOPLE[w] || {}).name || '';
  const mains = () => K.allTx().filter(t => !(K.isLinked(t) && K.mainOf(t)));
  const cats = T => (K.APP.cats || {})[T] || [];
  const sum = (o) => Object.values(o).reduce((a, b) => a + b, 0);
  const MONTHS = ['january', 'february', 'march', 'april', 'may', 'june', 'july', 'august', 'september', 'october', 'november', 'december'];

  /* ---------- styles + UI ---------- */
  const css = document.createElement('style');
  css.textContent = `
  #aibtn{border-radius:50%;background:var(--ink);color:var(--bg);display:grid;place-items:center}
  #aipanel{position:fixed;inset:0;z-index:55;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
  #aipanel header{display:flex;align-items:center;gap:10px;padding:14px 16px;border-bottom:1px solid var(--line)}
  #aipanel header b{font:900 26px/1 var(--fh);flex:1}#aipanel header small{display:block;font-family:inherit;font-size:12px;font-weight:600;line-height:1.3;color:var(--mute);margin-top:4px;letter-spacing:0}
  #aipanel header button{border-radius:999px;padding:8px 14px;font-weight:700;background:var(--card)}
  #ailog{flex:1;overflow-y:auto;padding:14px 16px;display:flex;flex-direction:column;gap:10px}
  .aim{max-width:88%;padding:11px 14px;border-radius:18px;font-size:15px;line-height:1.45;white-space:pre-wrap;word-wrap:break-word}
  .aim.me{align-self:flex-end;background:var(--ink);color:var(--bg);border-bottom-right-radius:6px}
  .aim.bot{align-self:flex-start;background:var(--card);border-bottom-left-radius:6px}
  .aim .src{display:block;font-size:11px;font-weight:800;color:var(--mute);margin-bottom:4px;text-transform:uppercase;letter-spacing:.05em}
  .aim ul{margin:4px 0;padding-left:18px}.aim li{margin:2px 0}
  .aicard{align-self:stretch;border:2px solid var(--red);border-radius:20px;padding:14px;background:color-mix(in srgb,var(--red) 8%,var(--bg))}
  .aicard .amt{font:900 34px/1 var(--fh);margin:4px 0 8px}
  .aicard dl{display:grid;grid-template-columns:auto 1fr;gap:4px 12px;margin:0 0 12px;font-size:14px}.aicard dt{color:var(--mute);font-weight:700}.aicard dd{margin:0;font-weight:600}
  .aicard .btns{display:flex;gap:8px;flex-wrap:wrap}.aicard .btns button{border-radius:999px;padding:10px 16px;font-weight:800}
  .aicard .y{background:var(--red);color:#fff}.aicard .n{background:var(--card)}
  #aisug{display:flex;gap:8px;overflow-x:auto;padding:4px 16px 8px;scrollbar-width:none}#aisug button{flex:none;border-radius:999px;padding:8px 12px;background:var(--card);font-size:13px;font-weight:700}
  #aibar{display:flex;gap:8px;padding:8px 12px 12px;border-top:1px solid var(--line);align-items:flex-end}
  #aiin{flex:1;min-height:48px;max-height:120px;border-radius:24px;border:1px solid var(--line);background:var(--card);color:var(--ink);padding:12px 16px;font-size:16px;resize:none;font-family:inherit}
  #aimic,#aisend{flex:none;width:48px;height:48px;border-radius:50%;display:grid;place-items:center;font-size:20px;background:var(--card)}
  #aisend{background:var(--red);color:#fff}#aimic.on{background:var(--red);color:#fff;animation:aipulse 1s infinite}
  @keyframes aipulse{50%{transform:scale(1.08)}}
  .aidots i{display:inline-block;width:7px;height:7px;border-radius:50%;background:var(--mute);margin:0 2px;animation:aib 1s infinite}.aidots i:nth-child(2){animation-delay:.15s}.aidots i:nth-child(3){animation-delay:.3s}
  @keyframes aib{50%{opacity:.2}}
  .ai-home{background:var(--card);border-radius:22px;padding:14px 16px;margin:0 0 14px}.ai-home h3{margin:0 0 6px;font-size:18px;display:flex;justify-content:space-between}
  .ai-home p{margin:6px 0;font-size:14px}.ai-home button.linkish{min-height:auto;font-size:13px}
  `;
  document.head.appendChild(css);
  const btn = document.createElement('button'); btn.id = 'aibtn'; btn.setAttribute('aria-label', 'Ask Kibubu'); btn.textContent = '✨'; btn.hidden = true; (document.getElementById('hidebal') || document.body).insertAdjacentElement('afterend', btn);
  const panel = document.createElement('section'); panel.id = 'aipanel'; panel.hidden = true; panel.setAttribute('role', 'dialog'); panel.setAttribute('aria-label', 'Kibubu assistant');
  panel.innerHTML = '<header><b>Ask Kibubu<small id="aisub">Say or type: "add income from Zeno to Yea account 80000 today, December 2026 salary"</small></b><button id="aiclose">Close</button></header><div id="ailog" aria-live="polite"></div><div id="aisug"></div><div id="aibar"><textarea id="aiin" rows="1" placeholder="Ask or tell Kibubu…" aria-label="Message"></textarea><button id="aimic" aria-label="Speak">🎙</button><button id="aisend" aria-label="Send">➤</button></div>';
  document.body.appendChild(panel);
  const SUG = ['How are we doing this month?', 'Forecast this month', 'How much did we spend on transport this month?', 'Balance of M-Pesa', 'Can we afford 5000 for gifts?', 'What did Essie log yesterday?', 'Biggest expenses this month'];
  $('aisug').innerHTML = SUG.map(x => '<button>' + esc(x) + '</button>').join('');
  $('aisug').onclick = e => { const b = e.target.closest('button'); if (b) send(b.textContent); };

  function add(cls, html, src) { const d = document.createElement('div'); d.className = 'aim ' + cls; d.innerHTML = (src ? '<span class="src">' + src + '</span>' : '') + html; $('ailog').appendChild(d); $('ailog').scrollTop = 1e9; return d; }
  const md = t => esc(t).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/^\s*[-•*] (.+)$/gm, '<li>$1</li>').replace(/(<li>.*<\/li>\n?)+/gs, m => '<ul>' + m.replace(/\n/g, '') + '</ul>');
  function open() {
    panel.hidden = false; $('svbub').hidden = true;
    if (!$('ailog').children.length) { add('bot', md('Habari ' + name(S().who) + '! I can log entries for you, answer questions about your money, and forecast the month.\n\n' + insights().slice(0, 3).map(x => '- ' + x).join('\n')), 'Kibubu'); }
    setTimeout(() => $('aiin').focus(), 200);
  }
  function close() { panel.hidden = true; try { rec && rec.stop(); } catch (e) {} K.drawBubble && K.drawBubble(); }
  btn.onclick = open; $('aiclose').onclick = close;
  $('aisend').onclick = () => send($('aiin').value);
  $('aiin').addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send($('aiin').value); } });

  /* ---------- voice ---------- */
  let rec = null;
  $('aimic').onclick = () => {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR) { add('bot', 'Voice isn\'t available in this browser. Type instead, or set Chrome as your default browser.', 'Kibubu'); return; }
    if (rec) { try { rec.stop(); } catch (e) {} return; }
    rec = new SR(); rec.lang = 'en-KE'; rec.interimResults = true; rec.continuous = false;
    let fin = '';
    rec.onstart = () => { $('aimic').classList.add('on'); $('aiin').placeholder = 'Listening…'; };
    rec.onresult = e => { let t = ''; for (let i = 0; i < e.results.length; i++) { t += e.results[i][0].transcript; if (e.results[i].isFinal) fin = t; } $('aiin').value = t; };
    rec.onerror = e => { if (e.error === 'not-allowed') add('bot', 'Microphone not allowed. Allow it for Kibubu in the phone\'s settings, or type instead.', 'Kibubu'); else if (e.error === 'network') add('bot', 'Voice needs internet on this phone. Type instead while offline.', 'Kibubu'); };
    rec.onend = () => { $('aimic').classList.remove('on'); $('aiin').placeholder = 'Ask or tell Kibubu…'; rec = null; const v = (fin || $('aiin').value).trim(); if (v) send(v); };
    try { rec.start(); } catch (e) { rec = null; }
  };

  /* =====================================================================
     UNDERSTANDING COMMANDS
     ===================================================================== */
  const SMALL = { zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16, seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90 };
  function wordsToNum(t) {
    return t.replace(/\b((?:(?:zero|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen|fourteen|fifteen|sixteen|seventeen|eighteen|nineteen|twenty|thirty|forty|fifty|sixty|seventy|eighty|ninety|hundred|thousand|million|and|a)[\s-]*)+)\b/gi, m => {
      const w = m.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(x => x && x !== 'and');
      if (!w.some(x => x in SMALL || x === 'hundred' || x === 'thousand' || x === 'million')) return m;
      if (w.length === 1 && w[0] === 'a') return m;
      let total = 0, cur = 0;
      for (const x of w) { if (x === 'a') cur = cur || 1; else if (x in SMALL) cur += SMALL[x]; else if (x === 'hundred') cur = (cur || 1) * 100; else if (x === 'thousand') { total += (cur || 1) * 1000; cur = 0; } else if (x === 'million') { total += (cur || 1) * 1e6; cur = 0; } }
      return ' ' + (total + cur) + ' ';
    });
  }
  function findAmount(t) {
    const m = t.match(/(?:ksh|kes|sh\.?|shillings?)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|m|million|bob|shillings?|\/=)?\b/i);
    if (!m) return null;
    let v = +m[1].replace(/,/g, ''); const u = (m[2] || '').toLowerCase();
    if (u === 'k' || u === 'thousand') v *= 1000; if (u === 'm' || u === 'million') v *= 1e6;
    return { v, raw: m[0] };
  }
  const CATSYN = [[/zeno/, "Henry's Zeno Salary"], [/thika|sams/, "Essie's Thika Sams Salary"], [/sheer|logic/, 'Sheer Logic Salary'], [/side ?hustle|hustle|business/, 'Side Hustle'], [/interest/, 'Interest on Savings'], [/gift/, 'Gifts'],
    [/\brent\b|landlord/, 'Rent'], [/water/, 'Water'], [/\bgas\b|cylinder/, 'Gas'], [/electric|kplc|token|power/, 'Electricity'], [/wi-?fi|internet|zuku|faiba/, 'Wifi'], [/home twice|upcountry|shags|ushago/, 'Transport to Home Twice a Month'],
    [/transport|fare|matatu|uber|bolt|boda|commute/, 'Transport to Work'], [/soko|market|mama mboga|vegetables|sukuma/, 'Soko Shopping'], [/supermarket|naivas|quickmart|carrefour|groceries|grocery/, 'Supermarket Shopping'],
    [/groom|barber|haircut|shave/, 'Henry Grooming'], [/salon|beauty|retouch|nails/, 'Essie Hair Re-touch & Beauty'], [/airtime|bundles?|data/, 'Airtime'], [/charges|fees?|transaction cost/, 'Transaction Charges'],
    [/eat(ing)? out|restaurant|takeaway|take away|kfc|java|pizza|chicken|hotel/, 'Treat Eating Out'], [/medic|pharmacy|chemist|hospital|clinic|doctor|drugs/, 'Medication'], [/clothes|clothing|shoes|textile|dress|shirt/, 'Shoes, Clothing, Textiles'],
    [/misc(ellaneous|eleneous)? transport/, 'Miscellaneous transport'], [/lost money|wrong number|sent (in|by) (error|mistake)/, 'Lost money'], [/misc/, 'Misceleneous Expenses']];
  function findCat(t, T, who) {
    const L = cats(T), low = t.toLowerCase();
    if (/fuliza/.test(low)) return L.find(c => c === 'Fuliza ' + (/essie/.test(low) ? 'Essie' : /henry/.test(low) ? 'Henry' : name(who))) || '';
    if (/okoa/.test(low)) return L.find(c => c === 'Okoa Jahazi ' + (/essie/.test(low) ? 'Essie' : /henry/.test(low) ? 'Henry' : name(who))) || '';
    if (/salary/.test(low) && T === 'Income' && !/zeno|thika|sams|sheer/.test(low)) return L.find(c => c === (who === 'essie' ? "Essie's Thika Sams Salary" : "Henry's Zeno Salary")) || '';
    for (const [re, c] of CATSYN) if (re.test(low)) { const hit = L.find(x => x.toLowerCase() === c.toLowerCase()); if (hit) return hit; }
    let best = '', score = 0;
    for (const c of L) { const words = c.toLowerCase().split(/[^a-z0-9]+/).filter(w => w.length > 3); const sc = words.filter(w => low.includes(w)).length; if (sc > score) { score = sc; best = c; } }
    return best;
  }
  function acctMentions(t, who) {
    const low = t.toLowerCase(), out = [];
    const owner = (i) => { const pre = low.slice(Math.max(0, i - 14), i + 30); return /essie/.test(pre) ? 'essie' : /henry/.test(pre) ? 'henry' : who; };
    const pats = [[/\byea\b/g, () => 'Yea Transaction Account'], [/cytonn/g, () => 'Cytonn MMF'], [/co-?op|coop/g, () => 'Henry Co-op MMF (CL36348)'], [/emergency/g, () => 'Emergency Fund'], [/retire/g, () => 'Retirement Account'],
      [/m-?shwari|shwari/g, i => 'M-Shwari ' + name(owner(i))], [/m-?pesa|mpesa|em pesa/g, i => 'M-Pesa ' + name(owner(i))], [/\bcash\b/g, i => 'Cash ' + name(owner(i))]];
    for (const [re, f] of pats) { let m; while ((m = re.exec(low))) { const a = f(m.index); if (K.ACCTS().includes(a)) out.push({ a, i: m.index, prep: (low.slice(Math.max(0, m.index - 12), m.index).match(/\b(from|to|into|in|out of|via|using|with)\s*(?:my|our|the|his|her|essie'?s|henry'?s)?\s*$/) || [])[1] || '' }); } }
    return out.sort((x, y) => x.i - y.i);
  }
  function findDate(t) {
    const low = t.toLowerCase(), now = today();
    if (/day before yesterday/.test(low)) return addDays(now, -2);
    if (/yesterday|jana/.test(low)) return addDays(now, -1);
    if (/tomorrow|kesho/.test(low)) return addDays(now, 1);
    const wd = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
    const w = low.match(/\b(?:last |on )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
    if (w) { const target = wd.indexOf(w[1]); let d = now; for (let i = 0; i < 7; i++) { d = addDays(now, -i); if (new Date(d + 'T12:00:00').getDay() === target && (i > 0 || !/last/.test(w[0]))) break; } return d; }
    let m = low.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(?:of\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\b(?:\s+(\d{4}))?/) || null;
    if (m) { const mo = MONTHS.findIndex(x => x.startsWith(m[2])) + 1; return (m[3] || now.slice(0, 4)) + '-' + pad2(mo) + '-' + pad2(+m[1]); }
    m = low.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?\b(?!\s*\d{3})/);
    if (m) { const mo = MONTHS.findIndex(x => x.startsWith(m[1])) + 1; return now.slice(0, 4) + '-' + pad2(mo) + '-' + pad2(+m[2]); }
    m = low.match(/\bon (?:the )?(\d{1,2})(?:st|nd|rd|th)\b/);
    if (m) return now.slice(0, 8) + pad2(+m[1]);
    return now;
  }
  function findNote(t) {
    const m = t.match(/\b(?:and\s+)?(?:specify(?:ing)?|mark(?:ed)?|label(?:led)?|note(?:d)?|narrat(?:e|ion)|describe(?:d)?|description|memo|saying|say)\b(?:\s+(?:it|that|this))?(?:\s+(?:is|as|being|was|:))*\s+(.+)$/i)
      || t.match(/\b(?:it(?:'s| is| was)|being)\s+(?:for\s+|the\s+)?(.+)$/i);
    if (!m) return '';
    let n = m[1].replace(/\b(today|yesterday|jana|leo)\b\.?$/i, '').replace(/[.\s]+$/, '').trim();
    return n ? n.charAt(0).toUpperCase() + n.slice(1) : '';
  }
  const CMD = /\b(add|log|record|enter|capture|put|spent|spend|paid|pay|bought|buy|received|receive|got|earned|income|expense|transfer|move|moved|send|sent|save|saved|deposit|withdraw|withdrew)\b/i;
  const QUESTION = /^\s*(how|what|which|when|where|who|why|did|do|does|can|could|should|is|are|was|were|show|list|tell|give|compare|explain|forecast|predict)\b|\?\s*$/i;
  function parseCommand(text) {
    const who = S().who, t0 = wordsToNum(text), low = t0.toLowerCase();
    if (QUESTION.test(text) || !CMD.test(low)) return null;
    const amt = findAmount(t0.replace(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(19|20)\d{2}\b/gi, ' ').replace(/\b(19|20)\d{2}\s+(salary|pay|bonus)\b/gi, ' ').replace(/\b\d{1,2}(st|nd|rd|th)\b/gi, ' ').replace(/\b(?:on|the)\s+\d{1,2}\s+(?=jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/gi, ' ')); if (!amt || !(amt.v > 0)) return { need: 'amount' };
    let type = /\b(transfer|move|moved)\b/.test(low) || (/\b(send|sent)\b/.test(low) && acctMentions(t0, who).length >= 2) ? 'Transfer'
      : /\b(income|received|receive|got paid|earned|salary|pay ?day|interest)\b/.test(low) && !/\b(paid for|spent)\b/.test(low) ? 'Income'
      : /\b(save|saved|deposit|savings|withdraw|withdrew)\b/.test(low) ? 'Savings' : 'Expenses';
    const ac = acctMentions(t0, who), note = findNote(t0), d = findDate(t0);
    const D = { type, amt: String(amt.v), d, note, story: '', sign: 1, acct: '', cat: '' };
    if (type === 'Transfer') {
      const from = ac.find(x => x.prep === 'from') || ac[0], to = ac.find(x => /^(to|into|in)$/.test(x.prep) && x !== from) || ac.find(x => x !== from);
      D.acct = from ? from.a : ''; D.cat = to ? to.a : '';
      if (!D.acct || !D.cat) return { need: 'accounts', D };
      return { D };
    }
    if (type === 'Savings') {
      D.sign = /\b(withdraw|withdrew|took out|take out)\b/.test(low) ? -1 : 1;
      const into = ac.find(x => /^(to|into|in)$/.test(x.prep)) || ac[ac.length - 1], from = ac.find(x => x.prep === 'from' && x !== into);
      D.cat = into ? into.a : ''; D.acct = from ? from.a : '';
      if (!D.cat) return { need: 'category', D };
      return { D };
    }
    D.cat = findCat(t0, type, who);
    if (type === 'Income') { const into = ac.find(x => /^(to|into|in)$/.test(x.prep)) || ac[ac.length - 1]; D.acct = into ? into.a : ''; }
    else { const from = ac.find(x => /^(from|via|using|with|out of)$/.test(x.prep)) || ac[0]; D.acct = from ? from.a : (K.ACCTS().find(a => a === 'M-Pesa ' + name(who)) || ''); }
    if (!D.cat) return { need: 'category', D };
    return { D };
  }
  function cardFor(D, src) {
    const XF = D.type === 'Transfer', amt = +D.amt * (D.type === 'Savings' ? D.sign : 1);
    const rows = [['Type', XF ? 'Transfer' : D.type === 'Savings' ? (D.sign < 0 ? 'Savings · took out' : 'Savings · put in') : D.type], [XF ? 'To' : 'Category', D.cat], [XF ? 'From' : D.type === 'Income' ? 'Into' : D.type === 'Expenses' ? 'Paid from' : (D.sign < 0 ? 'Into' : 'From'), D.acct || 'No account'], ['Date', nice(D.d)], ['Note', D.note || '—'], ['By', name(S().who)]];
    const el = document.createElement('div'); el.className = 'aicard';
    el.innerHTML = '<span class="src" style="display:block;font-size:11px;font-weight:800;color:var(--mute);text-transform:uppercase;letter-spacing:.05em">' + (src || 'Kibubu') + ' · ready to log</span><div class="amt">' + money(Math.abs(amt)) + '</div><dl>' + rows.map(r => '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>').join('') + '</dl><div class="btns"><button class="y">Log it</button><button class="n e">Change</button><button class="n x">Cancel</button></div>';
    $('ailog').appendChild(el); $('ailog').scrollTop = 1e9;
    el.querySelector('.y').onclick = async () => {
      el.querySelectorAll('button').forEach(b => b.disabled = true);
      await K.addEntry({ ...D });
      K.sfx && K.sfx(K.sfxFor(D.type === 'Transfer' ? 'Savings' : D.type, XF)); K.burst(D.type === 'Transfer' ? 'Savings' : D.type);
      el.querySelector('.btns').innerHTML = '<b>✅ Logged.</b>'; add('bot', 'Done. ' + (D.acct ? (XF ? D.acct + ' → ' + D.cat : D.acct + (D.type === 'Income' ? ' goes up' : D.type === 'Expenses' ? ' goes down' : ' updated')) + '.' : ''), 'Kibubu');
    };
    el.querySelector('.e').onclick = () => { close(); K.openNew({ ...D }); };
    el.querySelector('.x').onclick = () => { el.querySelector('.btns').innerHTML = '<span style="color:var(--mute)">Cancelled.</span>'; };
  }

  /* =====================================================================
     FORECASTS & INSIGHTS
     ===================================================================== */
  const FIXED = new Set(['Rent', 'Water', 'Wifi', 'Gas', 'Electricity', 'Transport to Home Twice a Month']);
  function forecast() {
    const t = today(), ym = ymOf(t), [y, m] = ym.split('-').map(Number), dim = new Date(y, m, 0).getDate(), day = +t.slice(8), left = dim - day;
    const plan = K.planOf(ym, 'Expenses'), act = K.agg(ym, 'Expenses');
    const since = addDays(t, -20), rate = {};
    mains().filter(x => x.type === 'Expenses' && x.d >= since && x.d <= t && !FIXED.has(x.cat)).forEach(x => rate[x.cat] = (rate[x.cat] || 0) + x.amt / 21);
    const due = {}; try { (window.KF && KF._test.dueRecurring(40) || []).filter(o => o.d.slice(0, 7) === ym && o.it.type === 'Expenses').forEach(o => due[o.it.cat] = (due[o.it.cat] || 0) + o.it.amt); } catch (e) {}
    const names = new Set([...Object.keys(plan), ...Object.keys(act), ...Object.keys(rate), ...Object.keys(due)]), proj = {};
    names.forEach(c => { const a = act[c] || 0, p = plan[c] || 0; proj[c] = FIXED.has(c) ? Math.max(a + (due[c] || 0), p) : a + (rate[c] || 0) * left + (due[c] || 0); });
    const inc = sum(K.agg(ym, 'Income')), incPlan = sum(K.planOf(ym, 'Income')), sav = sum(K.agg(ym, 'Savings')), savPlan = sum(K.planOf(ym, 'Savings'));
    const expInc = Math.max(inc, incPlan), projSpend = sum(proj), planSpend = sum(plan);
    const risks = Object.keys(proj).filter(c => (plan[c] || 0) > 0 && proj[c] > plan[c] * 1.05).map(c => ({ c, p: plan[c], f: proj[c] })).sort((a, b) => (b.f - b.p) - (a.f - a.p));
    return { ym, day, dim, left, spent: sum(act), projSpend, planSpend, inc, incPlan, expInc, sav, savPlan, leftover: expInc - projSpend - savPlan, risks, proj, plan, act };
  }
  function anomalies() {
    const t = today(), wk0 = addDays(t, -6), M = mains().filter(x => x.type === 'Expenses'), out = [];
    const first = M.reduce((a, x) => x.d < a ? x.d : a, t); if (first > addDays(t, -27)) return out;
    const thisWk = {}, past = {}; M.forEach(x => { if (x.d >= wk0) thisWk[x.cat] = (thisWk[x.cat] || 0) + x.amt; else if (x.d >= addDays(t, -62)) past[x.cat] = (past[x.cat] || 0) + x.amt; });
    const weeks = Math.max(1, Math.min(8, Math.round((new Date(wk0) - new Date(Math.max(first, addDays(t, -62)))) / 6048e5)));
    Object.keys(thisWk).forEach(c => { const avg = (past[c] || 0) / weeks; if (avg > 0 && thisWk[c] > avg * 1.8 && thisWk[c] - avg > 300) out.push(c + ' this week is ' + (thisWk[c] / avg).toFixed(1) + '× your usual (' + money(thisWk[c]) + ' vs about ' + money(avg) + ').'); });
    return out;
  }
  function goalEtas() {
    const G = (window.KF && KF._test.goalState) ? [] : []; const L = ((S().set || {}).goals || {}).v || [];
    const ym = ymOf(today()); let s3 = 0; let mm = ym; for (let i = 0; i < 3; i++) { mm = prevYm(mm); s3 += sum(K.agg(mm, 'Savings')); } const avg = s3 / 3;
    return (Array.isArray(L) ? L : []).map(g => { const st = KF._test.goalState(g); if (st.need <= 0) return g.name + ': reached 🎉'; return g.name + ': ' + (avg > 0 ? 'at your recent pace (' + money(avg) + '/month) about ' + Math.ceil(st.need / avg) + ' months to go' : 'no saving in the last 3 months, so no date yet') + '; to make ' + K.monthName(g.due) + ' you need ' + money(Math.ceil(st.per)) + '/month.'; });
  }
  function insights() {
    const f = forecast(), out = [];
    out.push('This month you\'ve spent **' + money(f.spent) + '** in ' + f.day + ' days. At this pace you\'ll end near **' + money(f.projSpend) + '** against a plan of ' + money(f.planSpend) + (f.projSpend > f.planSpend ? ' — about ' + money(f.projSpend - f.planSpend) + ' over.' : ' — ' + money(f.planSpend - f.projSpend) + ' under. Nice.'));
    f.risks.slice(0, 2).forEach(r => out.push(r.c + ' is heading for ' + money(r.f) + ' vs ' + money(r.p) + ' planned.'));
    anomalies().slice(0, 1).forEach(a => out.push(a));
    const neg = Object.entries(K.savedBy('2000-01-01', '2999-12-31')).filter(([, a]) => a < -1); if (neg.length) out.push('Below zero in Kibubu: ' + neg.map(([c, a]) => c + ' ' + money(a)).join(', ') + '. Fix it from the 🐷 bubble if the real balance differs.');
    try { goalEtas().slice(0, 1).forEach(g => out.push('Goal ' + g)); } catch (e) {}
    return out;
  }

  /* =====================================================================
     BUILT-IN QUESTIONS
     ===================================================================== */
  function period(low) {
    const t = today(), ym = ymOf(t);
    if (/today|leo/.test(low)) return [t, t, 'today'];
    if (/yesterday|jana/.test(low)) return [addDays(t, -1), addDays(t, -1), 'yesterday'];
    if (/this week/.test(low)) { const x = new Date(t + 'T12:00:00'); x.setDate(x.getDate() - x.getDay()); return [ds(x), t, 'this week']; }
    if (/last week/.test(low)) { const x = new Date(t + 'T12:00:00'); x.setDate(x.getDate() - x.getDay() - 7); const a = ds(x); return [a, addDays(a, 6), 'last week']; }
    if (/last month/.test(low)) { const p = prevYm(ym); return [p + '-01', p + '-31', K.monthName(p)]; }
    if (/this year|year to date/.test(low)) return [ym.slice(0, 4) + '-01-01', t, 'this year'];
    const mo = MONTHS.findIndex(x => low.includes(x)); if (mo >= 0) { const y = (low.match(/\b(20\d{2})\b/) || [])[1] || ym.slice(0, 4), p = y + '-' + pad2(mo + 1); return [p + '-01', p + '-31', K.monthName(p)]; }
    return [ym + '-01', ym + '-31', 'this month'];
  }
  function totalBy(T, cat, a, b, who) {
    let s = 0; const ymA = a.slice(0, 7), ymB = b.slice(0, 7);
    if (a.endsWith('-01') && (b.endsWith('-31') || b === today()) && !who) { let m = ymA; while (m <= ymB) { const ag = K.agg(m, T); s += cat ? (ag[cat] || 0) : sum(ag); const [y, mm] = m.split('-').map(Number); m = mm === 12 ? (y + 1) + '-01' : y + '-' + pad2(mm + 1); } return s; }
    return mains().filter(x => x.type === T && x.d >= a && x.d <= b && (!cat || x.cat === cat) && (!who || x.by === who)).reduce((q, x) => q + x.amt, 0);
  }
  function answerBuiltIn(q) {
    const low = wordsToNum(q).toLowerCase().replace(/[?!.]+$/, ''), who = /\bessie\b/.test(low) ? 'essie' : /\bhenry\b/.test(low) ? 'henry' : /\b(i|my|me)\b/.test(low) ? S().who : null;
    const [a, b, lab] = period(low);
    if (/forecast|predict|projection|end of (the )?month|on track|how are we doing|how am i doing|insight|advice/.test(low)) {
      const f = forecast();
      return ['**' + K.monthName(f.ym) + ', day ' + f.day + ' of ' + f.dim + '**', '- Spent so far: ' + money(f.spent) + '; heading for **' + money(f.projSpend) + '** (plan ' + money(f.planSpend) + ')', '- Income: ' + money(f.inc) + ' in so far (plan ' + money(f.incPlan) + ')', '- Saved: ' + money(f.sav) + ' (target ' + money(f.savPlan) + ')', '- Expected left over at month end: **' + money(f.leftover) + '**']
        .concat(f.risks.slice(0, 4).map(r => '- ⚠️ ' + r.c + ': heading for ' + money(r.f) + ' vs ' + money(r.p))).concat(anomalies().slice(0, 2).map(x => '- 👀 ' + x)).concat((() => { try { return goalEtas().map(g => '- 🎯 ' + g); } catch (e) { return []; } })())
        .concat(['', 'Based on this month so far, your spending pace over the last 3 weeks, fixed bills at their plan, and recurring entries still due.']).join('\n');
    }
    let m = low.match(/afford\s+(?:kes\s*)?(\d[\d,]*)\s*(k)?(?:.*?\bfor\s+(.+))?/);
    if (m) {
      const x = +m[1].replace(/,/g, '') * (m[2] ? 1000 : 1), f = forecast(), cat = m[3] ? findCat(m[3], 'Expenses', S().who) : '';
      const roomCat = cat ? (f.plan[cat] || 0) - (f.act[cat] || 0) : null;
      return (x <= f.leftover ? '**Yes, probably.** ' : '**Tight.** ') + 'After expected spending and savings, this month should end with about ' + money(f.leftover) + (x <= f.leftover ? ', so ' + money(x) + ' leaves ' + money(f.leftover - x) + '.' : ', so ' + money(x) + ' would leave you ' + money(x - f.leftover) + ' short. Consider moving it to next month or cutting ' + (f.risks[0] ? f.risks[0].c : 'a flexible category') + '.') + (cat ? '\n\n' + cat + ' budget left this month: ' + money(roomCat) + '.' : '');
    }
    if (/balance|how much (is )?(in|on|left in)|account/.test(low) && !/spend|spent/.test(low)) {
      const bal = K.savedBy('2000-01-01', '2999-12-31'), ac = acctMentions(low, S().who);
      if (ac.length) return ac.map(x => '**' + x.a + '**: ' + money(bal[x.a] || 0)).join('\n') + '\n\nKibubu balances include the workbook history and every entry. Tap 🐷 → the account to fix one.';
      if (/saving|total/.test(low)) return 'Total savings right now: **' + money(sum(bal)) + '**\n' + Object.entries(bal).filter(([, v]) => Math.round(v)).sort((x, y) => y[1] - x[1]).map(([c, v]) => '- ' + c + ': ' + money(v)).join('\n');
    }
    if (/what did|show (me )?|list|entries|transactions|logged/.test(low)) {
      const L = mains().filter(x => x.d >= a && x.d <= b && (!who || x.by === who)).sort((x, y) => y.d.localeCompare(x.d) || (y.at || 0) - (x.at || 0)).slice(0, 12);
      if (!L.length) return 'Nothing logged ' + (who ? 'by ' + name(who) + ' ' : '') + lab + '.';
      return (who ? name(who) + '\'s' : 'Entries') + ' ' + lab + ':\n' + L.map(x => '- ' + nice(x.d) + ' · ' + x.cat + ' ' + (x.type === 'Income' ? '+' : x.type === 'Expenses' ? '−' : '') + money(Math.abs(x.amt)) + (x.note ? ' · ' + x.note : '') + (who ? '' : ' (' + name(x.by) + ')')).join('\n');
    }
    if (/biggest|largest|top|most/.test(low)) {
      const T = /income|earn/.test(low) ? 'Income' : 'Expenses', ag = {}; mains().filter(x => x.type === T && x.d >= a && x.d <= b).forEach(x => ag[x.cat] = (ag[x.cat] || 0) + x.amt);
      let m2 = ymOf(a); if (a.endsWith('-01')) { const g2 = K.agg(m2, T); Object.keys(g2).forEach(c => ag[c] = Math.max(ag[c] || 0, g2[c])); }
      const top = Object.entries(ag).sort((x, y) => y[1] - x[1]).slice(0, 5); if (!top.length) return 'No ' + T.toLowerCase() + ' ' + lab + ' yet.';
      return 'Top ' + T.toLowerCase() + ' ' + lab + ':\n' + top.map(([c, v], i) => (i + 1) + '. ' + c + ': ' + money(v)).join('\n');
    }
    if (/how much|total|spent|spend|earn|income|saved|save/.test(low)) {
      const T = /income|earn|received|got paid/.test(low) ? 'Income' : /saved|save|savings/.test(low) ? 'Savings' : 'Expenses';
      const cat = findCat(low, T, S().who), catOk = cat && CATSYN.some(([re, c]) => c === cat && re.test(low)) || (cat && low.includes(cat.toLowerCase().split(' ')[0]));
      const v = totalBy(T, catOk ? cat : '', a, b, who), pl = (lab === 'this month' && catOk) ? (K.planOf(ymOf(today()), T)[cat] || 0) : 0;
      return (who ? name(who) + ' ' : 'You ') + (T === 'Income' ? 'received' : T === 'Savings' ? 'saved' : 'spent') + ' **' + money(v) + '**' + (catOk ? ' on ' + cat : '') + ' ' + lab + '.' + (pl ? ' Budget: ' + money(pl) + ' (' + Math.round(v / pl * 100) + '%).' : '');
    }
    return null;
  }

  /* =====================================================================
     GEMINI (through the family Apps Script)
     ===================================================================== */
  function context() {
    const t = today(), ym = ymOf(t), pm = prevYm(ym), f = forecast();
    const mk = m => ({ income: K.agg(m, 'Income'), expenses: K.agg(m, 'Expenses'), savings: K.agg(m, 'Savings'), plan_expenses: K.planOf(m, 'Expenses'), plan_income: K.planOf(m, 'Income'), plan_savings: K.planOf(m, 'Savings') });
    const ent = mains().filter(x => x.d >= addDays(t, -75)).sort((a, b) => b.d.localeCompare(a.d)).slice(0, 120).map(x => { const lk = K.linkOf(x.id); return [x.d, x.type, x.cat, Math.round(x.amt), name(x.by), lk ? lk.cat : '', (x.note || '').slice(0, 60), (x.story || '').slice(0, 80)]; });
    const set = S().set || {}, v = k => (set[k] || {}).v;
    return { today: t, user: name(S().who), family: ['Henry', 'Essie'], currency: 'KES', this_month: mk(ym), last_month: mk(pm), forecast: { day: f.day, days_in_month: f.dim, spent: Math.round(f.spent), projected_spend: Math.round(f.projSpend), plan_spend: Math.round(f.planSpend), expected_leftover: Math.round(f.leftover), risks: f.risks.slice(0, 6).map(r => ({ category: r.c, plan: Math.round(r.p), projected: Math.round(r.f) })) },
      account_balances: Object.fromEntries(Object.entries(K.savedBy('2000-01-01', '2999-12-31')).map(([c, a]) => [c, Math.round(a)])), goals: v('goals') || [], debts: v('debts') || [], recurring: (v('recurring') || []).map(r => ({ cat: r.cat, type: r.type, amt: r.amt, freq: r.freq, start: r.start })),
      recent_entries_columns: ['date', 'type', 'category', 'amount', 'by', 'account', 'note', 'narration'], recent_entries: ent, categories: K.APP.cats, accounts: K.ACCTS() };
  }
  async function gemini(question, mode) {
    const C = window.KibubuGo && KibubuGo.Cloud.state();
    if (!C || !C.configured) throw { code: 'nosync' };
    if (!navigator.onLine) throw { code: 'offline' };
    const ctl = new AbortController(), tm = setTimeout(() => ctl.abort(), 45000);
    try {
      const r = await fetch(C.url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ key: C.code, dev: ((window.KibubuGo || {})._test || {}).st ? KibubuGo._test.st.token || '' : '', op: 'ask', mode, question, context: context() }), redirect: 'follow', signal: ctl.signal });
      const j = await r.json().catch(() => null);
      if (!j) throw { code: 'bad' };
      if (!j.ok) throw { code: j.error || 'bad', detail: j.detail };
      return j.answer || '';
    } catch (e) { if (e && e.name === 'AbortError') throw { code: 'slow' }; throw e.code ? e : { code: 'offline' }; } finally { clearTimeout(tm); }
  }
  /* 33.0: a built-in money coach from your own numbers, used when Gemini is busy or unavailable */
  async function coach(text) {
    if (!window.KM) return '';
    try { await KM.wbRows(); } catch (e) {}
    const fk = n => 'KES ' + K.fmt(Math.round(n)), M = KM.analyse(KM.periodOf('month')), All = KM.analyse(KM.periodOf('all')), D = All.deep, Dm = M.deep;
    const avgIn = D.months ? D.months.avgIncome : All.A.income, avgSp = D.months ? D.months.avgSpent : All.A.spent, kept = avgIn - avgSp;
    const tips = [];
    if (avgIn > 0) { const rate = All.A.income ? All.A.pots / All.A.income * 100 : 0, ten = Math.round(avgIn * .1 / 100) * 100;
      tips.push('**Pay yourself first.** On average about ' + fk(avgIn) + ' comes in each month and ' + fk(avgSp) + ' goes out' + (kept > 0 ? ', leaving ' + fk(kept) + '.' : '.') + ' You save about ' + Math.round(rate) + '% into pots. Move ' + fk(ten) + ' (10%) to savings the day income lands, before spending starts.'); }
    if (D.wants > 0 && All.A.spent > 0) tips.push('**Trim the wants.** Treats, eating out, gifts, clothes, grooming and misc. are ' + Math.round(D.wants / All.A.spent * 100) + '% of spending (' + fk(D.wants / Math.max(1, D.months ? D.months.n : 1)) + ' a month). Cutting a quarter of that saves about ' + fk(D.wants / Math.max(1, D.months ? D.months.n : 1) / 4) + ' a month.');
    if (D.small > 10) tips.push('**Watch the small spends.** ' + D.small + ' spends under KES 1,000 add up to ' + Math.round(D.smallV / All.A.spent * 100) + '% of everything you have spent. A weekly cash limit for small things keeps them from leaking.');
    const top = All.cats.filter(c => !/rent|water|electric|wifi/i.test(c[0]))[0]; if (top) tips.push('**Biggest flexible line: ' + top[0] + '** at ' + fk(top[1] / Math.max(1, D.months ? D.months.n : 1)) + ' a month on average. A 10% saving there is ' + fk(top[1] / Math.max(1, D.months ? D.months.n : 1) * .1) + ' a month.');
    if (M.watch.length) tips.push('**This month, watch ' + M.watch.map(w => w.c).join(', ') + '.** ' + M.watch.map(w => w.c + ' is on track for ' + fk(w.proj) + ' against ' + fk(w.plan)).join('; ') + '.');
    if (D.months && D.months.overBudget) tips.push('**Budget lines run over in ' + D.months.overBudget + ' of ' + D.months.n + ' months.** The overspend alerts in Kibubu now warn you at 80%, so you can slow down before it happens.');
    const fees = M.fees; if (fees > 0) tips.push('**Fuliza cost you ' + fk(fees) + ' this month.** Keeping a small buffer in M-Pesa avoids the access fees.');
    const G = KM.goals(); if (G.length) G.slice(0, 2).forEach(g => { const st = KM.goalStatus(g); if (st.left > 0) tips.push('**' + g.name + ':** set aside ' + fk(Math.ceil(st.per)) + ' a month for ' + st.months + ' months to reach ' + fk(st.target) + '.'); });
    else tips.push('**Give savings a target.** Add a goal in Money plan › Goals (for example an emergency fund of three months\' spending, about ' + fk(avgSp * 3) + ') and Kibubu will tell you how much to set aside each month.');
    return tips.length ? 'Here is my own read of your numbers:\n\n' + tips.slice(0, 6).map((t, i) => (i + 1) + '. ' + t).join('\n') : '';
  }
  function aiError(e) {
    const c = e && e.code;
    return c === 'nokey' ? (S().owner ? 'Smart answers aren\'t switched on yet. Add your free Gemini key to the Apps Script (see the guide, "Kibubu assistant").' : 'Smart answers aren\'t switched on yet. Ask Henry to add the Gemini key.')
      : c === 'offline' ? 'You\'re offline, so I can only answer with what\'s on the phone.' : c === 'nosync' ? 'Family sync isn\'t set up on this phone, so smart answers aren\'t available.'
      : c === 'busy' ? 'Gemini is very busy right now (all its models are). Try again in a few minutes.'
      : c === 'aikey' ? 'Gemini refused the request. The Gemini key in the Apps Script may need renewing.'
      : c === 'slow' ? 'Gemini took too long. Try again in a moment.' : c === 'key' ? 'The family code on this phone is wrong (Me → Family sync).'
      : 'Smart answers didn\'t work this time' + (e && e.detail ? ' (' + e.detail + ')' : '') + '. If it keeps happening, the Apps Script may need updating.';
  }

  /* =====================================================================
     CONVERSATION
     ===================================================================== */
  async function send(text) {
    text = String(text || '').trim(); if (!text) return;
    $('aiin').value = ''; add('me', esc(text));
    const p = parseCommand(text);
    if (p && p.D && !p.need) { add('bot', 'Here\'s what I understood. Check it, then tap Log it.', 'Kibubu'); cardFor(p.D); return; }
    if (p && p.need === 'amount') { add('bot', 'How much? Say it like "spent 500 on transport from M-Pesa".', 'Kibubu'); return; }
    if (p && p.need) {
      const wait = add('bot', '<span class="aidots"><i></i><i></i><i></i></span>', 'Gemini');
      try {
        const raw = await gemini(text, 'parse'), j = JSON.parse(raw.replace(/^```(json)?|```$/g, '').trim());
        wait.remove();
        if (j.error || !j.amount) { add('bot', md(j.error || 'I couldn\'t work that out. Try: "add expense 500 transport from M-Pesa today".'), 'Gemini'); return; }
        const D = { type: ['Expenses', 'Income', 'Savings', 'Transfer'].includes(j.type) ? j.type : p.D.type, amt: String(+j.amount), cat: j.type === 'Transfer' ? (j.to_account || '') : (j.category || ''), acct: j.account || '', d: /^\d{4}-\d{2}-\d{2}$/.test(j.date || '') ? j.date : p.D.d, note: j.note || p.D.note || '', story: '', sign: j.withdraw ? -1 : 1 };
        const okCat = D.type === 'Transfer' || D.type === 'Savings' ? K.ACCTS().includes(D.cat) : cats(D.type).includes(D.cat);
        if (!okCat) { add('bot', 'I\'m not sure which category that is. Tap Change to pick it.', 'Gemini'); }
        if (D.acct && !K.ACCTS().includes(D.acct)) D.acct = '';
        cardFor(D, 'Gemini');
      } catch (e) {
        wait.remove();
        add('bot', (p.need === 'accounts' ? 'Which accounts? Say "transfer 3000 from M-Pesa to M-Shwari".' : 'Which category is it? Tap Change to pick it, or say it again with the category, e.g. "spent 500 on transport".') + (e && e.code && e.code !== 'offline' ? '\n\n' + aiError(e) : ''), 'Kibubu');
        if (p.D) cardFor({ ...p.D });
      }
      return;
    }
    const local = answerBuiltIn(text);
    const openEnded = /\b(why|should|advice|advise|tips?|recommend|suggest|plan|explain|compare|help me|how can|how do|what if|ideas?|strategy|cut|reduce|improve)\b/i.test(text);
    if (local && !openEnded) { add('bot', md(local), 'Kibubu'); return; }
    const wait = add('bot', '<span class="aidots"><i></i><i></i><i></i></span>', 'Gemini');
    try { const ans = await gemini(text, 'chat'); wait.remove(); add('bot', md(ans.trim() || 'No answer came back.'), '✨ Gemini'); }
    catch (e) {
      const money = /sav|spend|budget|cut|reduce|improve|better|money|afford|tips?|advice|advise|plan|goal|debt|fuliza|wants?/i.test(text);
      const tip = money ? await coach(text).catch(() => '') : '';
      if (tip) { wait.remove(); add('bot', md(tip + '\n\n_' + aiError(e) + ' This answer came from Kibubu itself._'), 'Kibubu'); return; }
      wait.remove(); add('bot', md((local ? local + '\n\n' : '') + aiError(e) + (local ? '' : '\n\nI can still answer things like "how much did we spend on food this month", "forecast this month" or "balance of M-Pesa".')), 'Kibubu'); }
  }

  /* ---------- home card + visibility ---------- */
  function homeCard() {
    const el = $('ai-home'); if (!el) return;
    if (!S().who || S().tab !== 'home') return;
    const ins = insights().slice(0, 2);
    el.innerHTML = '<div class="ai-home"><h3>✨ Kibubu thinks<button class="linkish" id="ai-more">Ask Kibubu</button></h3>' + ins.map(x => '<p>' + md(x) + '</p>').join('') + '</div>';
    $('ai-more').onclick = open;
  }
  setInterval(() => { btn.hidden = !S().who; if (!S().who && !panel.hidden) close(); }, 500);
  const oldRender = window.KF && KF.render;
  if (window.KF) KF.render = function () { oldRender && oldRender.apply(this, arguments); try { homeCard(); } catch (e) { console.error(e); } };
  window.KA = { parseCommand, answerBuiltIn, forecast, insights, send, open, close, context };
})();
