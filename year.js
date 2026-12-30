/* Kibubu 38.0 — Year in Kibubu.
   A tap-through story of one person's year, built only from Kibubu's own entries (plus the workbook history).
   Essie sees only her own entries. Henry can switch between his own and the family's.
   Each card can be shared as a picture. Shows on Home from 15 Dec to 31 Jan; always under More. */
(() => {
  const $ = id => document.getElementById(id);
  const K = () => window.K, S = () => window.K && K().S;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(n).toLocaleString('en-KE');
  const pct = (a, b) => b > 0 ? Math.round(100 * a / b) : 0;
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const SIKU = ['Jumapili', 'Jumatatu', 'Jumanne', 'Jumatano', 'Alhamisi', 'Ijumaa', 'Jumamosi'];
  const MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const NAME = w => w === 'essie' ? 'Essie' : 'Henry';
  const corr = t => t.type === 'Savings' && /^(recon\b|balance correction\b)/i.test(String(t.note || '').trim());
  const linked = t => typeof t.id === 'string' && /L$/.test(t.id);
  const COST = /^(transaction charges|fuliza|loan interest)/i;
  const WALLET = /^(m-pesa|cash)/i;
  /* card colours: [background, strong text, soft text, accent] — fixed so shared pictures look the same everywhere */
  const PAL = {
    coral: ['#FAECE7', '#712B13', '#993C1D', '#D85A30'], purple: ['#EEEDFE', '#3C3489', '#534AB7', '#7F77DD'],
    teal: ['#E1F5EE', '#085041', '#0F6E56', '#1D9E75'], amber: ['#FAEEDA', '#633806', '#854F0B', '#BA7517'],
    blue: ['#E6F1FB', '#0C447C', '#185FA5', '#378ADD'], pink: ['#FBEAF0', '#72243E', '#993556', '#D4537E'],
    green: ['#EAF3DE', '#27500A', '#3B6D11', '#639922'], dark: ['#1F2B24', '#F2F5F0', '#B9C8BE', '#97C459']
  };

  /* ------------------------------------------------------------------ data */
  let hist = null;
  async function loadHist() {
    if (hist) return hist;
    try { const a = await (await fetch('hist.json')).json(); hist = a.map((x, i) => ({ id: 'wb' + i, d: x[0], type: x[1], cat: x[2], amt: +x[3], note: x[4] || '', by: '', wb: true })); }
    catch (e) { hist = []; }
    return hist;
  }
  function entries(scope, withLinked) {
    const who = NAME(S().who);
    const all = (K().allTx() || []).concat(hist || []).filter(t => t && t.d && (withLinked || !linked(t)) && !corr(t));
    if (scope === 'family') return all;
    return all.filter(t => t.by === who || (who === 'Henry' && t.wb));
  }
  const years = scope => [...new Set(entries(scope).map(t => +t.d.slice(0, 4)))].filter(y => y > 2000).sort();

  function build(year, scope) {
    const L = entries(scope).filter(t => +t.d.slice(0, 4) === year);
    const ex = L.filter(t => t.type === 'Expenses' && t.amt > 0), inc = L.filter(t => t.type === 'Income' && t.amt > 0);
    const sum = a => a.reduce((s, t) => s + t.amt, 0);
    const by = (a, f) => { const o = {}; a.forEach(t => { const k = f(t); o[k] = (o[k] || 0) + t.amt; }); return Object.entries(o).sort((x, y) => y[1] - x[1]); };
    const out = sum(ex), inn = sum(inc);
    const cats = by(ex, t => t.cat), src = by(inc, t => t.cat);
    const wd = new Array(7).fill(0); ex.forEach(t => { wd[new Date(t.d + 'T12:00:00').getDay()] += t.amt; });
    const peak = wd.indexOf(Math.max(...wd));
    const days = by(ex, t => t.d), top = days[0];
    const topItems = top ? by(ex.filter(t => t.d === top[0]), t => t.cat).slice(0, 3) : [];
    const months = by(ex, t => t.d.slice(5, 7));
    const big = inc.slice().sort((a, b) => b.amt - a.amt)[0];
    const sav = entries(scope, true).filter(t => +t.d.slice(0, 4) === year && t.type === 'Savings' && !WALLET.test(t.cat));
    const grew = by(sav, t => t.cat).filter(x => Math.abs(x[1]) >= 1);
    const saved = grew.reduce((s, x) => s + x[1], 0);
    const cost = by(ex.filter(t => COST.test(t.cat)), t => t.cat), costT = cost.reduce((s, x) => s + x[1], 0);
    const dset = [...new Set(L.map(t => t.d))].sort(); let streak = 0, run = 0, prev = null;
    dset.forEach(d => { const t = new Date(d + 'T12:00:00'); run = prev && (t - prev) / 864e5 < 1.5 ? run + 1 : 1; streak = Math.max(streak, run); prev = t; });
    const countCat = {}; ex.forEach(t => { countCat[t.cat] = (countCat[t.cat] || 0) + 1; });
    const often = Object.entries(countCat).sort((a, b) => b[1] - a[1])[0];
    const who = scope === 'family' ? 'The family' : NAME(S().who);
    const C = [];
    if (ex.length + inc.length < 3) {
      C.push({ pal: 'dark', kick: 'Year in Kibubu', title: (scope === 'family' ? 'The family\u2019s' : who + '\u2019s') + ' ' + year, big: '', intro: true,
        lines: [['Not enough entries yet', ''], ['Log what you spend and receive, and your story builds itself', '']], empty: true,
        say: ['Sasa ' + who + '! Mwaka huu bado entries ni chache. Andika matumizi yako, na story yako itajijenga.', 'Not enough entries for this year yet. Log what you spend, and your story builds itself.'] });
      return C;
    }
    C.push({ pal: 'dark', kick: 'Year in Kibubu', title: (scope === 'family' ? 'The family\u2019s' : who + '\u2019s') + ' ' + year, big: '', lines: [[fmt(L.length) + ' entries', ''], ['Tap the right side to go on', '']], intro: true });
    if (out > 0) C.push({ pal: 'coral', kick: 'Money out', title: 'Where it went', big: 'KES ' + fmt(out),
      bar: cats.slice(0, 3).map(c => c[1] / out),
      lines: cats.slice(0, 3).map((c, i) => [(i + 1) + ' \u00b7 ' + c[0], fmt(c[1]) + ' \u00b7 ' + pct(c[1], out) + '%']).concat(cats.length > 3 ? [['Everything else', fmt(out - cats.slice(0, 3).reduce((s, c) => s + c[1], 0))]] : []) });
    if (inn > 0) C.push({ pal: 'teal', kick: 'Money in', title: 'Where it came from', big: 'KES ' + fmt(inn),
      lines: src.slice(0, 3).map((c, i) => [(i + 1) + ' \u00b7 ' + c[0], fmt(c[1]) + ' \u00b7 ' + pct(c[1], inn) + '%']).concat(big ? [['Biggest single', fmt(big.amt) + ' \u00b7 ' + big.cat]] : []) });
    if (out > 0) C.push({ pal: 'purple', kick: 'Weekly rhythm', title: DAYS[peak] + 's led the week', big: pct(wd[peak], out) + '%', sub: 'of what was spent',
      week: wd.map(x => x / Math.max(...wd)), peak, lines: [] });
    if (top) C.push({ pal: 'amber', kick: 'Biggest spending day', title: new Date(top[0] + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }), big: 'KES ' + fmt(top[1]),
      lines: topItems.map(c => [c[0], fmt(c[1])]) });
    if (grew.length) C.push({ pal: 'green', kick: 'Savings', title: saved >= 0 ? 'Your savings grew' : 'You drew on savings', big: 'KES ' + fmt(Math.abs(saved)),
      lines: grew.slice(0, 4).map(c => [c[0], (c[1] >= 0 ? '+' : '\u2212') + fmt(Math.abs(c[1]))]) });
    if (costT > 0) C.push({ pal: 'pink', kick: 'Cost of money', title: 'What money itself cost', big: 'KES ' + fmt(costT), sub: pct(costT, out) + '% of everything spent',
      lines: cost.map(c => [c[0], fmt(c[1])]) });
    C.push({ pal: 'blue', kick: 'Habits', title: streak >= 7 ? streak + ' days in a row' : 'Every entry counts', big: fmt(L.length), sub: 'entries this year',
      lines: [['Longest logging streak', streak + (streak === 1 ? ' day' : ' days')]].concat(often ? [['Most logged', often[0] + ' \u00b7 ' + often[1] + ' times']] : []).concat(months[0] ? [['Busiest month', MON[+months[0][0] - 1]]] : []) });
    const persona = (() => {
      const r = out > 0 ? saved / Math.max(inn, out) : 0, t0 = (cats[0] || [''])[0];
      if (r > 0.15) return ['The builder', 'Money kept moving into savings'];
      if (/rent|school|food|supermarket|soko/i.test(t0)) return ['The provider', 'Home came first'];
      if (/transport|fare|fuel/i.test(t0)) return ['Always on the move', 'The road took the most'];
      if (costT > out * 0.05) return ['The comeback year', 'Next year, fewer fees'];
      return ['Steady hands', 'Every shilling had a place'];
    })();
    C.push({ pal: 'dark', kick: 'That\u2019s your year', title: persona[0], big: year + '', sub: persona[1],
      grid: [['Money out', fmt(out)], ['Money in', fmt(inn)], ['Saved', (saved >= 0 ? '' : '\u2212') + fmt(Math.abs(saved))], ['Cost of money', fmt(costT)]], lines: [] });
    /* narration, Kenyan style: Swahili and Sheng with English where people mix it in; an English line for phones without a Swahili voice */
    const nm = scope === 'family' ? 'familia' : who, n = x => Math.round(x).toString();
    const PERS = { 'The builder': 'mjenzi', 'The provider': 'mlezi wa boma', 'Always on the move': 'mtu wa safari', 'The comeback year': 'mwaka wa comeback', 'Steady hands': 'mkono imara' };
    const SAY = {
      'Year in Kibubu': ['Sasa ' + nm + '! Karibu kwa mwaka wako wa ' + year + ' ndani ya Kibubu. Twende pamoja!', 'Hey ' + nm + '! Welcome to your ' + year + ' in Kibubu. Let\u2019s go!'],
      'Money out': cats[0] ? ['Pesa ilitoka shilingi ' + n(out) + '. Nambari moja ni ' + cats[0][0] + ', asilimia ' + pct(cats[0][1], out) + ' ya yote.', 'Money out: ' + n(out) + ' shillings. Number one was ' + cats[0][0] + ', ' + pct(cats[0][1], out) + ' percent of it all.'] : null,
      'Money in': src[0] ? ['Pesa iliingia shilingi ' + n(inn) + '. Mostly kutoka ' + src[0][0] + '. Baraka!', 'Money in: ' + n(inn) + ' shillings, mostly from ' + src[0][0] + '.'] : null,
      'Weekly rhythm': ['Siku yako ya matumizi ni ' + SIKU[peak] + '. Asilimia ' + pct(wd[peak], out) + ' ya pesa yote ilitumika ' + SIKU[peak] + '.', DAYS[peak] + ' led your week, with ' + pct(wd[peak], out) + ' percent of all you spent.'],
      'Biggest spending day': top ? ['Siku ulitumia zaidi: shilingi ' + n(top[1]) + ' kwa siku moja. Hiyo siku ilikuwa heavy!', 'Your biggest day: ' + n(top[1]) + ' shillings in one day. That was a heavy one!'] : null,
      'Savings': saved >= 0 ? ['Akiba yako iliongezeka shilingi ' + n(saved) + '. Pole pole ndio mwendo!', 'Your savings grew by ' + n(saved) + ' shillings. Slowly but surely!'] : ['Ulitoa kwa akiba shilingi ' + n(-saved) + '. Hakuna noma, tunajenga tena.', 'You drew ' + n(-saved) + ' shillings from savings. No problem, we build again.'],
      'Cost of money': ['Pesa yenyewe ilikugharimu shilingi ' + n(costT) + ': charges, Fuliza na riba. Mwaka ujao, tupunguze hizo.', 'Money itself cost you ' + n(costT) + ' shillings in charges, Fuliza and interest. Next year, let\u2019s cut that down.'],
      'Habits': ['Uliandika entries ' + n(L.length) + '. Streak yako ndefu ni siku ' + streak + ' mfululizo. Respect!', 'You logged ' + n(L.length) + ' entries. Your longest streak was ' + streak + ' days in a row. Respect!'],
      'That\u2019s your year': ['Mwaka wako kwa kifupi: ' + (PERS[persona[0]] || persona[0]) + '. Asante kwa kuwa na Kibubu. Heri ya mwaka mpya!', 'Your year in a word: ' + persona[0] + '. Thank you for keeping Kibubu. Happy new year!']
    };
    C.forEach(c => { if (SAY[c.kick]) c.say = SAY[c.kick]; });
    return C;
  }

  /* ------------------------------------------------------------------ view */
  const st = document.createElement('style');
  st.textContent = `
  #yrp{position:fixed;inset:0;z-index:45;background:#111;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
  #yrp[hidden]{display:none}
  .yr-bars{position:absolute;top:calc(10px + env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:4px;z-index:3}
  .yr-bars i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.3)} .yr-bars i.on{background:#fff}
  .yr-top{position:absolute;top:calc(20px + env(safe-area-inset-top));left:12px;right:12px;display:flex;gap:8px;align-items:center;z-index:3}
  .yr-top .sp{flex:1}
  .yr-top button{min-height:40px;padding:0 14px;border-radius:20px;background:rgba(255,255,255,.16);color:#fff;font:600 14px/1 var(--fb)}
  .yr-top button[aria-pressed=true]{background:#fff;color:#111}
  .yr-card{position:relative;width:min(92vw,420px);height:min(78vh,720px);border-radius:24px;padding:28px 24px;display:flex;flex-direction:column;overflow:hidden;font-family:var(--fb)}
  .yr-k{margin:30px 0 0;font-size:15px;font-weight:600}
  .yr-t{margin:6px 0 0;font:800 30px/1.15 var(--fh)}
  .yr-b{margin:22px 0 4px;font:800 46px/1 var(--fh);letter-spacing:-.01em}
  .yr-s{margin:0 0 14px;font-size:15px}
  .yr-bar{display:flex;height:12px;border-radius:6px;overflow:hidden;margin:6px 0 16px;background:rgba(255,255,255,.7)}
  .yr-l{display:flex;justify-content:space-between;gap:10px;font-size:16px;line-height:1.35;padding:8px 0;border-bottom:1px solid rgba(0,0,0,.08)}
  .yr-l span:last-child{font-weight:700;text-align:right;white-space:nowrap}
  .yr-wk{display:flex;align-items:flex-end;gap:6px;height:110px;margin:10px 0 6px}
  .yr-wk div{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end;font-size:12px;font-weight:600}
  .yr-wk b{display:block;width:100%;border-radius:6px}
  .yr-g{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:10px}
  .yr-g div{border-radius:14px;padding:12px;border:1px solid rgba(255,255,255,.25)}
  .yr-g p{margin:0;font-size:13px} .yr-g b{font:800 20px/1.2 var(--fh)}
  .yr-yrs{display:flex;flex-wrap:wrap;gap:8px;margin-top:auto;position:relative;z-index:4}
  .yr-yrs button{min-height:40px;padding:0 16px;border-radius:20px;border:1px solid rgba(255,255,255,.35);color:inherit;font-weight:700}
  .yr-yrs button[aria-pressed=true]{background:#fff;color:#1F2B24}
  .yr-tap{position:absolute;top:80px;bottom:80px;width:40%;z-index:2;background:none} .yr-tap.l{left:0} .yr-tap.r{right:0}
  .yr-foot{display:flex;gap:10px;margin-top:14px;position:relative;z-index:4}
  .yr-foot button{min-height:46px;padding:0 18px;border-radius:23px;background:#fff;color:#111;font:700 15px/1 var(--fb)}
  .yr-foot button.g{background:rgba(255,255,255,.16);color:#fff}
  #yr-home{display:flex;align-items:center;gap:12px;width:100%;margin:0 0 14px;padding:14px 16px;border-radius:18px;background:#1F2B24;color:#F2F5F0;text-align:left;font-weight:700;font-size:15px}
  #yr-home small{display:block;font-weight:500;color:#B9C8BE;font-size:13px;margin-top:2px}
  #yr-home .x{margin-left:auto;width:36px;height:36px;border-radius:50%;background:rgba(255,255,255,.12);color:#fff;flex:none}
  html.desk #yrp .yr-card{height:min(82vh,760px)}
  `;
  document.head.appendChild(st);


  /* ------------------------------------------------------------------ sound: an original benga-style loop made on the phone, and spoken narration */
  const prefKey = k => 'kibubu-yr-' + k + '-' + ((S() && S().who) || '');
  const getPref = k => { try { return localStorage.getItem(prefKey(k)) !== '0'; } catch (e) { return true; } };
  const setPref = (k, v) => { try { localStorage.setItem(prefKey(k), v ? '1' : '0'); } catch (e) {} };
  const M = { ctx: null, master: null, timer: null, next: 0, step: 0, on: false, noise: null };
  const BPM = 128, SIX = 60 / BPM / 4;
  const hz = m => 440 * Math.pow(2, (m - 69) / 12);
  const CH = [[62, 66, 69], [67, 71, 74], [69, 73, 76], [67, 71, 74]];   // D, G, A, G
  const LEAD = [0, 1, 2, 1, 0, 2, 1, 2, 0, 1, 2, 1, 2, 1, 0, 1];
  const BASS = [1, 0, 0, 1, 0, 0, 1, 0, 1, 0, 0, 1, 0, 0, 1, 0];
  function voice(t, f, dur, type, vol, cut) {
    const o = M.ctx.createOscillator(), g = M.ctx.createGain(), fl = M.ctx.createBiquadFilter();
    o.type = type; o.frequency.setValueAtTime(f, t); fl.type = 'lowpass'; fl.frequency.setValueAtTime(cut || 4000, t);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(fl); fl.connect(g); g.connect(M.master); o.start(t); o.stop(t + dur + 0.02);
  }
  function hit(t, vol, hp, dur) {
    const src = M.ctx.createBufferSource(), g = M.ctx.createGain(), fl = M.ctx.createBiquadFilter();
    src.buffer = M.noise; fl.type = 'highpass'; fl.frequency.value = hp;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(fl); fl.connect(g); g.connect(M.master); src.start(t); src.stop(t + dur + 0.02);
  }
  function kick(t) {
    const o = M.ctx.createOscillator(), g = M.ctx.createGain();
    o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.12);
    g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
    o.connect(g); g.connect(M.master); o.start(t); o.stop(t + 0.22);
  }
  function tick() {
    while (M.next < M.ctx.currentTime + 0.12) {
      const t = M.next, i = M.step % 16, bar = Math.floor(M.step / 16) % 4, ch = CH[bar];
      voice(t, hz(ch[LEAD[i]] + 12 + (i % 8 === 7 ? 2 : 0)), 0.18, 'triangle', 0.16, 3200);          // picked lead guitar
      if (i % 4 === 2) ch.forEach(n => voice(t, hz(n), 0.09, 'square', 0.025, 1800));                 // off-beat rhythm guitar
      if (BASS[i]) voice(t, hz(ch[0] - 24 + (i === 6 || i === 14 ? 7 : 0)), 0.22, 'sine', 0.32, 600);  // bass
      hit(t, i % 2 ? 0.05 : 0.09, 7000, 0.05);                                                          // shaker
      if (i === 0 || i === 8) kick(t);
      if (i === 4 || i === 12) hit(t, 0.18, 1500, 0.12);                                                // snare
      M.next += SIX; M.step++;
    }
  }
  function musicStart() {
    if (M.on || !getPref('music')) return;
    try {
      if (!M.ctx) {
        const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
        M.ctx = new AC(); M.master = M.ctx.createGain(); M.master.gain.value = 0.0001; M.master.connect(M.ctx.destination);
        const b = M.ctx.createBuffer(1, M.ctx.sampleRate * 0.5, M.ctx.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; M.noise = b;
      }
      if (M.ctx.state === 'suspended') M.ctx.resume();
      M.next = M.ctx.currentTime + 0.05; M.step = 0; M.on = true;
      M.master.gain.cancelScheduledValues(M.ctx.currentTime); M.master.gain.setTargetAtTime(talking ? 0.07 : 0.22, M.ctx.currentTime, 0.4);
      M.timer = setInterval(tick, 25); tick();
    } catch (e) { M.on = false; }
  }
  function musicStop() {
    if (!M.on) return; M.on = false; clearInterval(M.timer);
    try { M.master.gain.setTargetAtTime(0.0001, M.ctx.currentTime, 0.15); setTimeout(() => { if (!M.on && M.ctx) M.ctx.suspend(); }, 600); } catch (e) {}
  }
  const duck = on => { try { if (M.on) M.master.gain.setTargetAtTime(on ? 0.07 : 0.22, M.ctx.currentTime, 0.25); } catch (e) {} };
  let talking = false, swVoice, enVoice, voicesReady = false;
  function pickVoices() {
    const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || []; if (!vs.length) return;
    swVoice = vs.find(v => /^sw/i.test(v.lang)) || null;
    enVoice = vs.find(v => /en[-_]KE/i.test(v.lang)) || vs.find(v => /en[-_](NG|ZA|GB|IN)/i.test(v.lang)) || vs.find(v => /^en/i.test(v.lang)) || null;
    voicesReady = true;
  }
  if (window.speechSynthesis) { pickVoices(); speechSynthesis.onvoiceschanged = pickVoices; }
  function speak(c) {
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel(); talking = false; duck(false);
    if (!c || !c.say || !getPref('voice')) return;
    if (!voicesReady) pickVoices();
    const u = new SpeechSynthesisUtterance(swVoice ? c.say[0] : c.say[1]);
    if (swVoice) { u.voice = swVoice; u.lang = swVoice.lang; } else if (enVoice) { u.voice = enVoice; u.lang = enVoice.lang; } else u.lang = 'en-GB';
    u.rate = 0.98; u.pitch = 1.02;
    u.onstart = () => { talking = true; duck(true); }; u.onend = u.onerror = () => { talking = false; duck(false); };
    setTimeout(() => { if (P && !P.hidden && cards[idx] === c) speechSynthesis.speak(u); }, 350);
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden && P && !P.hidden) { musicStop(); if (window.speechSynthesis) speechSynthesis.cancel(); } else if (!document.hidden && P && !P.hidden) musicStart(); });

  let P = null, cards = [], idx = 0, year = 0, scope = 'me';
  function cardHtml(c, i) {
    const p = PAL[c.pal];
    let h = '<div class="yr-card" style="background:' + p[0] + ';color:' + p[1] + '">'
      + '<p class="yr-k" style="color:' + p[2] + '">' + esc(c.kick) + '</p><p class="yr-t">' + esc(c.title) + '</p>';
    if (c.big) h += '<p class="yr-b">' + esc(c.big) + '</p>';
    if (c.sub) h += '<p class="yr-s" style="color:' + p[2] + '">' + esc(c.sub) + '</p>';
    if (c.bar) h += '<div class="yr-bar">' + c.bar.map((w, k) => '<span style="width:' + (w * 100).toFixed(1) + '%;background:' + p[3] + ';opacity:' + (1 - k * 0.28) + '"></span>').join('') + '</div>';
    if (c.week) h += '<div class="yr-wk">' + [1, 2, 3, 4, 5, 6, 0].map(d => '<div><b style="height:' + Math.max(4, c.week[d] * 90) + 'px;background:' + (d === c.peak ? p[3] : p[3] + '55') + '"></b>' + DAYS[d].slice(0, 3) + '</div>').join('') + '</div>';
    h += (c.lines || []).map(l => '<div class="yr-l"><span>' + esc(l[0]) + '</span><span>' + esc(l[1]) + '</span></div>').join('');
    if (c.grid) h += '<div class="yr-g">' + c.grid.map(g => '<div><p style="color:' + p[2] + '">' + esc(g[0]) + '</p><b>' + esc(g[1]) + '</b></div>').join('') + '</div>';
    if (c.intro) {
      const ys = years(scope);
      h += '<div class="yr-yrs" role="group" aria-label="Choose a year">' + ys.map(y => '<button data-yr="' + y + '" aria-pressed="' + (y === year) + '">' + y + '</button>').join('') + '</div>';
    }
    const bs = c.pal === 'dark' ? '' : ' style="background:' + p[1] + ';color:' + p[0] + '"';
    if (c.empty) h += '';
    else if (i === cards.length - 1) h += '<div class="yr-foot"><button id="yr-share"' + bs + '>Share this card</button><button class="g" id="yr-again"' + (c.pal === 'dark' ? '' : ' style="background:' + p[3] + '33;color:' + p[1] + '"') + '>Start again</button></div>';
    else if (!c.intro) h += '<div class="yr-foot" style="margin-top:auto"><button id="yr-share"' + bs + '>Share this card</button></div>';
    return h + '</div>';
  }
  function draw() {
    const c = cards[idx];
    P.innerHTML = '<div class="yr-bars">' + cards.map((_, i) => '<i class="' + (i <= idx ? 'on' : '') + '"></i>').join('') + '</div>'
      + '<div class="yr-top">' + (S().owner ? '<button data-sc="me" aria-pressed="' + (scope === 'me') + '">Me</button><button data-sc="family" aria-pressed="' + (scope === 'family') + '">Family</button>' : '')
      + '<span class="sp"></span><button data-snd="music" aria-pressed="' + getPref('music') + '" aria-label="Music">\u266B</button><button data-snd="voice" aria-pressed="' + getPref('voice') + '" aria-label="Narration">\uD83D\uDDE3</button><button id="yr-x" aria-label="Close">\u2715</button></div>'
      + '<button class="yr-tap l" aria-label="Previous card"></button><button class="yr-tap r" aria-label="Next card"></button>'
      + cardHtml(c, idx);
    speak(c);
  }
  function go(d) { const n = idx + d; if (n < 0 || n >= cards.length) return; idx = n; draw(); }
  async function open(y) {
    await loadHist();
    if (!P) {
      P = document.createElement('div'); P.id = 'yrp'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Year in Kibubu');
      document.body.appendChild(P);
      P.addEventListener('click', e => {
        const t = e.target;
        if (t.closest('#yr-x')) return close();
        if (t.closest('.yr-tap.r')) return go(1);
        if (t.closest('.yr-tap.l')) return go(-1);
        if (t.closest('#yr-again')) { idx = 0; return draw(); }
        if (t.closest('#yr-share')) return share();
        const sn = t.closest('[data-snd]');
        if (sn) { const k = sn.dataset.snd, v = !getPref(k); setPref(k, v); sn.setAttribute('aria-pressed', v);
          if (k === 'music') { if (v) musicStart(); else musicStop(); } else speak(v ? cards[idx] : null); return; }
        const yb = t.closest('[data-yr]'); if (yb) { year = +yb.dataset.yr; cards = build(year, scope); idx = 0; return draw(); }
        const sb = t.closest('[data-sc]'); if (sb) { scope = sb.dataset.sc; if (!years(scope).includes(year)) year = years(scope).pop() || year; cards = build(year, scope); idx = 0; return draw(); }
      });
      let x0 = null;
      P.addEventListener('touchstart', e => { x0 = e.touches[0].clientX; }, { passive: true });
      P.addEventListener('touchend', e => { if (x0 == null) return; const dx = e.changedTouches[0].clientX - x0; x0 = null; if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1); });
      document.addEventListener('keydown', e => { if (!P || P.hidden) return; if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); else if (e.key === 'Escape') close(); });
    }
    if (!S().owner) scope = 'me';
    const ys = years(scope), now = new Date();
    year = y || (ys.includes(now.getFullYear()) && now.getMonth() >= 10 ? now.getFullYear() : (now.getMonth() === 0 && ys.includes(now.getFullYear() - 1) ? now.getFullYear() - 1 : (ys.pop() || now.getFullYear())));
    cards = build(year, scope); idx = 0; P.hidden = false; musicStart(); draw();
  }
  function close() { if (P) P.hidden = true; musicStop(); if (window.speechSynthesis) speechSynthesis.cancel(); }

  /* ------------------------------------------------------------------ share as a picture */
  function picture(c) {
    const W = 1080, H = 1920, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d'), p = PAL[c.pal];
    const font = (w, s) => { g.font = w + ' ' + s + 'px ' + (getComputedStyle(document.body).fontFamily || 'sans-serif'); };
    g.fillStyle = p[0]; g.fillRect(0, 0, W, H);
    let y = 230; g.textBaseline = 'alphabetic';
    font('600', 44); g.fillStyle = p[2]; g.fillText(c.kick, 90, y); y += 100;
    font('800', 84); g.fillStyle = p[1];
    const wrap = (txt, max, lh) => { const words = String(txt).split(' '); let line = ''; words.forEach(w => { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > max && line) { g.fillText(line, 90, y); y += lh; line = w; } else line = t; }); if (line) { g.fillText(line, 90, y); y += lh; } };
    wrap(c.title, W - 180, 96);
    if (c.big) { y += 150; font('800', 150); g.fillText(c.big, 90, y); y += 80; }
    if (c.sub) { font('500', 44); g.fillStyle = p[2]; g.fillText(c.sub, 90, y); y += 70; }
    if (c.week) {
      const bw = 110, gap = 25, base = y + 330;
      [1, 2, 3, 4, 5, 6, 0].forEach((d, k) => { const h = Math.max(12, c.week[d] * 280); g.fillStyle = d === c.peak ? p[3] : p[3] + '55'; g.fillRect(90 + k * (bw + gap), base - h, bw, h); font('600', 34); g.fillStyle = p[1]; g.fillText(DAYS[d].slice(0, 3), 100 + k * (bw + gap), base + 50); });
      y = base + 120;
    }
    font('500', 46);
    (c.lines || []).forEach(l => { y += 90; g.fillStyle = p[1]; g.fillText(l[0], 90, y); font('700', 46); const w = g.measureText(l[1]).width; g.fillText(l[1], W - 90 - w, y); font('500', 46); g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(90, y + 30, W - 180, 2); });
    if (c.grid) { y += 60; c.grid.forEach((x, k) => { const cx = 90 + (k % 2) * 460, cy = y + Math.floor(k / 2) * 230; g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 3; g.strokeRect(cx, cy, 430, 200); font('500', 38); g.fillStyle = p[2]; g.fillText(x[0], cx + 30, cy + 70); font('800', 64); g.fillStyle = p[1]; g.fillText(x[1], cx + 30, cy + 160); }); }
    font('700', 40); g.fillStyle = p[2]; g.fillText('Year in Kibubu \u00b7 ' + year, 90, H - 120);
    return new Promise(r => cv.toBlob(r, 'image/png'));
  }
  async function share() {
    try {
      const b = await picture(cards[idx]), f = new File([b], 'Kibubu ' + year + ' card ' + (idx + 1) + '.png', { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Year in Kibubu ' + year }); return; }
      const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    } catch (e) { if (!e || e.name !== 'AbortError') try { K().toast('Could not share this card'); } catch (x) {} }
  }

  /* ------------------------------------------------------------------ Home card, 15 Dec to 31 Jan */
  function season() { const d = new Date(), m = d.getMonth(); return (m === 11 && d.getDate() >= 15) ? d.getFullYear() : (m === 0 ? d.getFullYear() - 1 : 0); }
  function homeCard() {
    const y = season(), have = !!(K() && S() && S().who);
    let el = $('yr-home');
    const key = have ? 'kibubu-yr-hide-' + S().who + '-' + y : '';
    let hidden = true; try { hidden = !y || !have || !!localStorage.getItem(key); } catch (e) {}
    if (hidden) { if (el) el.remove(); return; }
    if (!el && $('hero')) {
      el = document.createElement('button'); el.id = 'yr-home';
      el.innerHTML = '<span>Your ' + y + ' in Kibubu is ready<small>Tap through your year, card by card</small></span><span class="x" role="button" tabindex="0" aria-label="Hide for this year">\u2715</span>';
      el.addEventListener('click', e => { if (e.target.closest('.x')) { try { localStorage.setItem(key, '1'); } catch (x) {} el.remove(); return; } open(y); });
      const anchor = $('sh-home') && getComputedStyle($('sh-home')).display !== 'none' ? $('sh-home') : $('hero');
      anchor.insertAdjacentElement('afterend', el);
    }
  }
  setInterval(() => { try { homeCard(); } catch (e) {} }, 1500);

  window.KY = { _M: M, _tick: () => tick(), open, close, isOpen: () => !!P && !P.hidden, build: (y, s) => build(y, s || 'me'), years, loadHist };
})();
