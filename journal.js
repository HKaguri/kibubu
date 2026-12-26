/* Kibubu 37.5 — Money journal.
   Notes about how money felt and why: cravings, urges resisted, impulse buys, wins, worries, reflections.
   Each note is one family setting  jn:<who>:<id>  so it syncs like everything else.
   Shared with the partner by default; "Only me" notes are held back by the server (Code.gs) from the other person's devices.
   Edits are marked "edited", deletions leave a visible "note deleted" line: the journal stays honest. */
(() => {
  const K = () => window.K;
  const $ = id => document.getElementById(id);
  const S = () => K().S;
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = n => Math.round(+n || 0).toLocaleString('en-US');
  const pad = n => String(n).padStart(2, '0');
  const ymd = t => { const d = new Date(t); return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); };
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  const TYPES = {
    craving: { n: 'Craving', i: '🍫', d: 'I wanted to spend', amt: 'What it would cost', kept: false, c: '#e8912d' },
    resisted: { n: 'Resisted', i: '🛡️', d: 'I said no to spending', amt: 'Money I kept', kept: true, c: '#1f9d61' },
    impulse: { n: 'Impulse buy', i: '⚡', d: 'I spent without a plan', amt: 'Money spent', kept: false, c: '#d9452b' },
    win: { n: 'Money win', i: '🏆', d: 'Something went well', amt: 'Money gained or kept', kept: true, c: '#c79a12' },
    worry: { n: 'Worry', i: '🌧️', d: 'Money is on my mind', amt: 'Amount involved', kept: false, c: '#5b7bb5' },
    reflect: { n: 'Reflection', i: '💭', d: 'Thinking it through', amt: 'Amount involved', kept: false, c: '#8a6fb0' }
  };
  const ORDER = ['craving', 'resisted', 'impulse', 'win', 'worry', 'reflect'];
  const TRIG = ['Bored', 'Tired', 'Hungry', 'Stressed', 'With friends', 'Payday', 'Saw an ad', 'Celebrating', 'Sad or low', 'Habit', 'Treat myself', 'Passing a shop', 'Other'];
  const FEEL = [['😣', 'Rough'], ['😕', 'Uneasy'], ['😐', 'Okay'], ['🙂', 'Good'], ['😄', 'Great']];
  const PARTS = [['Morning', 5, 12], ['Afternoon', 12, 17], ['Evening', 17, 21], ['Night', 21, 29]];
  const partOf = t => { const h = new Date(t).getHours(), x = h < 5 ? h + 24 : h; return (PARTS.find(p => x >= p[1] && x < p[2]) || PARTS[3])[0]; };
  const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  /* ---------------- data ---------------- */
  function notes() {
    const set = (S() && S().set) || {}, out = [];
    Object.keys(set).forEach(k => {
      const m = /^jn:(henry|essie):(.+)$/.exec(k); if (!m) return;
      let v = set[k].v; if (typeof v === 'string') { try { v = JSON.parse(v); } catch (e) { return; } }
      if (!v || typeof v !== 'object') return;
      out.push(Object.assign({ who: m[1], id: m[2] }, v, { key: k }));
    });
    return out.sort((a, b) => (b.at || 0) - (a.at || 0));
  }
  const me = () => S() && S().who;
  const visible = n => !n.hidden && (!n.priv || n.who === me());
  const nameOf = w => (K().PEOPLE[w] || { name: w }).name;
  async function save(n) {
    const v = Object.assign({}, n); delete v.key; delete v.id; delete v.who;
    await K().setSetting('jn:' + n.who + ':' + n.id, v);
  }

  /* ---------------- periods ---------------- */
  const st = { view: 'notes', per: 'week', off: 0, who: 'both', type: '' };
  function range(per, off) {
    const now = new Date(); let a, b, label;
    if (per === 'day') { a = new Date(now.getFullYear(), now.getMonth(), now.getDate() + off); b = new Date(a); b.setDate(b.getDate() + 1); label = off === 0 ? 'Today' : off === -1 ? 'Yesterday' : a.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); }
    else if (per === 'week') { const d = (now.getDay() + 6) % 7; a = new Date(now.getFullYear(), now.getMonth(), now.getDate() - d + off * 7); b = new Date(a); b.setDate(b.getDate() + 7); const e = new Date(b - 1); label = off === 0 ? 'This week' : off === -1 ? 'Last week' : a.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' – ' + e.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); }
    else if (per === 'month') { a = new Date(now.getFullYear(), now.getMonth() + off, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 1); label = a.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }); }
    else if (per === 'year') { a = new Date(now.getFullYear() + off, 0, 1); b = new Date(a.getFullYear() + 1, 0, 1); label = String(a.getFullYear()); }
    else { a = new Date(2000, 0, 1); b = new Date(3000, 0, 1); label = 'All time'; }
    return { a: +a, b: +b, label };
  }
  function inView(list) {
    const r = range(st.per, st.off);
    return list.filter(n => n.at >= r.a && n.at < r.b && (st.who === 'both' || n.who === st.who));
  }

  /* ---------------- styles ---------------- */
  const css = `
#jnp{position:fixed;inset:0;z-index:56;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
#jnp[hidden]{display:none}
#jnp header{display:flex;align-items:center;gap:10px;padding:14px 16px 6px}
#jnp header b{font:800 26px/1 var(--fh);flex:1;letter-spacing:-.015em}
#jnp header .jx{width:40px;height:40px;border-radius:50%;background:var(--card);font-size:20px;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
#jnp header .btn{min-height:40px;padding:0 16px}
#jnp .jbar{padding:4px 16px 8px;display:grid;gap:8px;flex:none}
#jnp .jrow{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}#jnp .jrow::-webkit-scrollbar{display:none}
#jnp .jrow button{flex:none;min-height:34px;padding:0 13px;border-radius:999px;background:var(--card);color:var(--ink);font-weight:600;font-size:13.5px;box-shadow:inset 0 0 0 1px var(--line)}
#jnp .jrow button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}
#jnp .jseg{display:grid;grid-template-columns:1fr 1fr;background:var(--elev,var(--card));border-radius:999px;padding:4px}
#jnp .jseg button{min-height:36px;border-radius:999px;font-weight:700;color:var(--mute)}
#jnp .jseg button[aria-pressed=true]{background:var(--card);color:var(--ink);box-shadow:0 1px 3px rgba(0,0,0,.12)}
#jnp .jnav{display:flex;align-items:center;gap:6px}
#jnp .jnav b{flex:1;text-align:center;font-weight:700}
#jnp .jnav button{width:34px;height:34px;border-radius:50%;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);font-size:18px;color:var(--ink)}
#jnp .jnav button:disabled{opacity:.35}
#jnp .jbody{flex:1;overflow-y:auto;padding:4px 16px 28px;overscroll-behavior:contain}
.jn{background:var(--card);border-radius:18px;padding:14px 14px 12px;margin:0 0 10px;box-shadow:var(--lift,inset 0 0 0 1px var(--line));position:relative}
.jn .jh{display:flex;align-items:center;gap:8px;font-size:13px;color:var(--mute);font-weight:600;flex-wrap:wrap}
.jn .jt{display:inline-flex;align-items:center;gap:5px;font-weight:700;color:var(--jc);background:color-mix(in srgb,var(--jc) 13%,transparent);border-radius:999px;padding:3px 10px 3px 8px}
.jn .jw{color:var(--ink)}
.jn .jtx{margin:9px 0 0;font-size:15.5px;line-height:1.5;white-space:pre-wrap;overflow-wrap:anywhere}
.jn .jtags{display:flex;flex-wrap:wrap;gap:6px;margin-top:9px}
.jn .jtags span{font-size:12.5px;font-weight:600;padding:3px 9px;border-radius:999px;background:var(--elev,var(--bg));color:var(--ink)}
.jn .jamt{margin-top:9px;font-weight:700;font-size:14px}
.jn .jamt.k{color:var(--pos)}.jn .jamt.s{color:var(--neg)}
.jn .jact{display:flex;gap:14px;margin-top:10px}
.jn .jact button{font-size:13px;font-weight:700;color:var(--mute);text-decoration:underline;text-underline-offset:3px}
.jn.del{background:none;box-shadow:inset 0 0 0 1px dashed var(--line);border:1px dashed var(--line);color:var(--mute);font-size:13px;padding:10px 14px}
.jday{font-size:13px;font-weight:700;color:var(--mute);margin:14px 2px 8px}
.jempty{text-align:center;color:var(--mute);padding:36px 12px;line-height:1.55}
.jempty b{display:block;color:var(--ink);font-size:17px;margin-bottom:4px}
.jsum{display:grid;gap:12px}
.jsum .jbig{background:var(--card);border-radius:20px;padding:16px;box-shadow:var(--lift,inset 0 0 0 1px var(--line))}
.jsum .jbig h3{font:800 22px/1.2 var(--fh);margin:0 0 4px;letter-spacing:-.01em}
.jsum .jbig p{margin:0;color:var(--mute);line-height:1.5}
.jsum .jtiles{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.jsum .jtile{background:var(--card);border-radius:18px;padding:12px 14px;box-shadow:var(--lift,inset 0 0 0 1px var(--line))}
.jsum .jtile span{display:block;font-size:12.5px;color:var(--mute);font-weight:600}
.jsum .jtile b{display:block;font:800 22px/1.15 var(--fh);margin-top:4px;font-variant-numeric:tabular-nums}
.jsum .jtile small{display:block;font-size:12px;color:var(--mute);margin-top:2px}
.jsum .jsec{background:var(--card);border-radius:18px;padding:14px;box-shadow:var(--lift,inset 0 0 0 1px var(--line))}
.jsum .jsec h4{margin:0 0 10px;font-size:15px}
.jsum .jb{display:grid;grid-template-columns:110px 1fr 34px;gap:10px;align-items:center;font-size:13.5px;margin:7px 0}
.jsum .jb i{display:block;height:8px;border-radius:8px;background:var(--elev,var(--line));overflow:hidden}
.jsum .jb i u{display:block;height:100%;border-radius:8px;background:var(--red)}
.jsum .jb em{font-style:normal;text-align:right;color:var(--mute);font-weight:700;font-variant-numeric:tabular-nums}
.jsum ul{margin:0;padding-left:18px;line-height:1.6}
.jsum .jshare{justify-self:start}
/* composer */
.jc h3{margin-bottom:6px}
.jc .jtypes{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:10px 0 12px}
.jc .jtypes button{display:grid;justify-items:center;gap:2px;padding:10px 4px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1.5px var(--line);font-size:13px;font-weight:700;color:var(--ink)}
.jc .jtypes button i{font-style:normal;font-size:22px}
.jc .jtypes button[aria-pressed=true]{box-shadow:inset 0 0 0 2.5px var(--jc);background:color-mix(in srgb,var(--jc) 10%,var(--card))}
.jc label.jl{display:block;font-size:13px;font-weight:700;color:var(--mute);margin:12px 0 6px}
.jc textarea,.jc input[type=number]{width:100%;box-sizing:border-box;border-radius:14px;padding:12px;font:inherit;font-size:15.5px;background:var(--card);color:var(--ink);border:0;box-shadow:inset 0 0 0 1.5px var(--line)}
.jc textarea{min-height:96px;resize:vertical;line-height:1.45}
.jc .jchips{display:flex;flex-wrap:wrap;gap:6px}
.jc .jchips button{min-height:32px;padding:0 12px;border-radius:999px;background:var(--card);box-shadow:inset 0 0 0 1.5px var(--line);font-size:13px;font-weight:600;color:var(--ink)}
.jc .jchips button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}
.jc .jfeel{display:flex;gap:6px}
.jc .jfeel button{flex:1;display:grid;justify-items:center;padding:6px 0;border-radius:12px;background:var(--card);box-shadow:inset 0 0 0 1.5px var(--line);font-size:22px}
.jc .jfeel button small{font-size:11px;font-weight:600;color:var(--mute)}
.jc .jfeel button[aria-pressed=true]{box-shadow:inset 0 0 0 2.5px var(--red)}
.jc .jkept{display:grid;gap:6px;margin-top:8px}
.jc .jkept label{display:flex;gap:10px;align-items:flex-start;font-size:14px;line-height:1.35;padding:10px 12px;border-radius:12px;background:var(--card);box-shadow:inset 0 0 0 1.5px var(--line)}
.jc .jkept input{margin-top:3px;accent-color:var(--red)}
.jc .jkept small{display:block;color:var(--mute);font-size:12.5px}
.jc .jpriv{display:flex;gap:10px;align-items:center;margin:14px 0 4px;font-size:14px;font-weight:600}
.jc .jpriv input{width:20px;height:20px;accent-color:var(--red)}
.jc .jpriv small{display:block;font-weight:500;color:var(--mute);font-size:12.5px}
/* home card */
#jn-home{background:var(--card);border-radius:var(--rc,20px);padding:14px 16px;margin:14px 0;box-shadow:var(--lift,inset 0 0 0 1px var(--line))}
#jn-home .jhh{display:flex;align-items:center;gap:10px}
#jn-home .jhh i{font-style:normal;font-size:24px;width:42px;height:42px;display:grid;place-items:center;border-radius:14px;background:color-mix(in srgb,var(--red) 12%,transparent);flex:none}
#jn-home .jhh div{flex:1;min-width:0}
#jn-home .jhh b{display:block;font:800 17px/1.2 var(--fh)}
#jn-home .jhh small{display:block;color:var(--mute);font-size:13px;line-height:1.35;margin-top:2px}
#jn-home .jhp{margin:10px 0 0;font-size:14px;line-height:1.45;color:var(--ink);display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
#jn-home .jhp em{font-style:normal;color:var(--mute);font-weight:600}
#jn-home .jhb{display:flex;gap:8px;margin-top:12px}
#jn-home .jhb .btn{flex:1;min-height:42px}
#jn-home.hot{box-shadow:inset 0 0 0 2px var(--red),var(--lift,none)}
html.desk #jnp{left:auto!important;right:0;width:min(640px,calc(100vw - var(--sw)));border-left:1px solid var(--line);box-shadow:-24px 0 80px rgba(0,0,0,.35);animation:ddraw .26s cubic-bezier(.2,.9,.3,1)}
html.desk #jn-home{margin:0}
`;
  const style = document.createElement('style'); style.id = 'jncss'; style.textContent = css; document.head.appendChild(style);

  /* ---------------- panel ---------------- */
  const panel = document.createElement('section');
  panel.id = 'jnp'; panel.hidden = true; panel.setAttribute('aria-label', 'Money journal');
  panel.innerHTML = '<header><button class="jx" id="jn-x" aria-label="Close">‹</button><b>Money journal</b><button class="btn red" id="jn-new">Write</button></header>' +
    '<div class="jbar"><div class="jseg" role="group" aria-label="View"><button data-jv="notes">Notes</button><button data-jv="sum">Summary</button></div>' +
    '<div class="jrow" id="jn-per" role="group" aria-label="Period">' + [['day', 'Day'], ['week', 'Week'], ['month', 'Month'], ['year', 'Year'], ['all', 'All time']].map(([k, n]) => '<button data-jp="' + k + '">' + n + '</button>').join('') + '</div>' +
    '<div class="jnav"><button id="jn-prev" aria-label="Earlier">‹</button><b id="jn-lab"></b><button id="jn-next" aria-label="Later">›</button></div>' +
    '<div class="jrow" id="jn-who" role="group" aria-label="Whose notes"></div></div>' +
    '<div class="jbody" id="jn-body"></div>';
  document.body.appendChild(panel);

  function open(view, per) {
    if (!me()) return;
    if (view) st.view = view; if (per) { st.per = per; st.off = 0; }
    panel.hidden = false; draw();
  }
  function close() { panel.hidden = true; drawHome(); }
  $('jn-x').onclick = close;
  $('jn-new').onclick = () => compose();
  panel.addEventListener('click', e => {
    const v = e.target.closest('[data-jv]'); if (v) { st.view = v.dataset.jv; return draw(); }
    const p = e.target.closest('[data-jp]'); if (p) { st.per = p.dataset.jp; st.off = 0; return draw(); }
    const w = e.target.closest('[data-jw]'); if (w) { st.who = w.dataset.jw; return draw(); }
    const ed = e.target.closest('[data-jed]'); if (ed) { const n = notes().find(x => x.key === ed.dataset.jed); if (n) compose(n); return; }
    const dl = e.target.closest('[data-jdel]'); if (dl) return del(dl.dataset.jdel);
    if (e.target.id === 'jn-share') return share();
  });
  $('jn-prev').onclick = () => { st.off--; draw(); };
  $('jn-next').onclick = () => { if (st.off < 0) { st.off++; draw(); } };

  function draw() {
    if (panel.hidden) return;
    panel.querySelectorAll('[data-jv]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.jv === st.view)));
    panel.querySelectorAll('[data-jp]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.jp === st.per)));
    $('jn-who').innerHTML = [['both', 'Both of us'], ['henry', 'Henry'], ['essie', 'Essie']].map(([k, n]) => '<button data-jw="' + k + '" aria-pressed="' + (st.who === k) + '">' + n + (k === me() ? ' (me)' : '') + '</button>').join('');
    const r = range(st.per, st.off);
    $('jn-lab').textContent = r.label; $('jn-next').disabled = st.off >= 0 || st.per === 'all'; $('jn-prev').disabled = st.per === 'all';
    $('jn-body').innerHTML = st.view === 'sum' ? summaryHtml() : notesHtml();
  }

  function noteHtml(n) {
    const who = nameOf(n.who), when = new Date(n.at), mine = n.who === me();
    if (n.del) return '<div class="jn del">' + esc(who) + ' deleted a note written ' + when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + ' at ' + when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '.</div>';
    const T = TYPES[n.type] || TYPES.reflect, f = FEEL[(n.feel || 0) - 1];
    const kept = T.kept && n.amt > 0, spent = n.type === 'impulse' && n.amt > 0;
    const amt = n.amt > 0 ? '<div class="jamt ' + (kept ? 'k' : spent ? 's' : '') + '">' + (kept ? 'Kept KES ' + fmt(n.amt) + (n.kept === 'save' ? ' · chose to move it to savings' : ' · counted, not moved') : spent ? 'Spent KES ' + fmt(n.amt) : 'KES ' + fmt(n.amt)) + '</div>' : '';
    return '<article class="jn" style="--jc:' + T.c + '"><div class="jh"><span class="jt">' + T.i + ' ' + T.n + '</span><span class="jw">' + esc(who) + '</span><span>' + when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '</span>' + (n.priv ? '<span title="Only ' + esc(who) + ' sees this">🔒 Only me</span>' : '') + (n.ed ? '<span>· edited ' + new Date(n.ed).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) + '</span>' : '') + (f ? '<span title="' + f[1] + '">' + f[0] + '</span>' : '') + '</div>' +
      (n.txt ? '<p class="jtx">' + esc(n.txt) + '</p>' : '') +
      ((n.trig || []).length ? '<div class="jtags">' + n.trig.map(t => '<span>' + esc(t) + '</span>').join('') + '</div>' : '') + amt +
      (mine ? '<div class="jact"><button data-jed="' + esc(n.key) + '">Edit</button><button data-jdel="' + esc(n.key) + '">Delete</button></div>' : '') + '</article>';
  }
  function notesHtml() {
    const all = notes().filter(n => n.del || visible(n)), list = inView(all);
    if (!list.length) return '<div class="jempty"><b>No notes ' + (st.per === 'all' ? 'yet' : 'in this ' + (st.per === 'day' ? 'day' : st.per)) + '</b>A craving you beat, a buy you regret, a worry, a win: one line is enough. Over time your journal shows what drives your spending.</div>';
    let out = '', last = '';
    list.forEach(n => { const d = ymd(n.at); if (d !== last) { last = d; out += '<div class="jday">' + new Date(n.at).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: new Date(n.at).getFullYear() === new Date().getFullYear() ? undefined : 'numeric' }) + '</div>'; } out += noteHtml(n); });
    return out;
  }

  /* ---------------- summary ---------------- */
  function stats(list) {
    const L = list.filter(n => !n.del && visible(n));
    const c = t => L.filter(n => n.type === t).length;
    const urges = c('craving') + c('resisted') + c('impulse');
    const resisted = c('resisted');
    const kept = L.filter(n => (TYPES[n.type] || {}).kept && n.amt > 0);
    const keptSum = kept.reduce((a, n) => a + (+n.amt || 0), 0);
    const toSave = kept.filter(n => n.kept === 'save').reduce((a, n) => a + (+n.amt || 0), 0);
    const impSum = L.filter(n => n.type === 'impulse').reduce((a, n) => a + (+n.amt || 0), 0);
    const trig = {}; L.forEach(n => (n.trig || []).forEach(t => trig[t] = (trig[t] || 0) + 1));
    const urgeNotes = L.filter(n => n.type === 'craving' || n.type === 'resisted' || n.type === 'impulse');
    const parts = {}; urgeNotes.forEach(n => { const p = partOf(n.at); parts[p] = (parts[p] || 0) + 1; });
    const days = {}; urgeNotes.forEach(n => { const d = DAYS[new Date(n.at).getDay()]; days[d] = (days[d] || 0) + 1; });
    const feels = L.filter(n => n.feel).map(n => n.feel), feel = feels.length ? feels.reduce((a, b) => a + b, 0) / feels.length : 0;
    const noteDays = new Set(L.map(n => ymd(n.at))).size;
    const byWho = {}; L.forEach(n => byWho[n.who] = (byWho[n.who] || 0) + 1);
    return { L, c, urges, resisted, keptSum, toSave, impSum, trig, parts, days, feel, noteDays, byWho, urgeN: urgeNotes.length };
  }
  function movedToSavings(r) {   // real savings entries logged from the journal ("Kept: …")
    try { return K().allTx().filter(t => t.type === 'Savings' && /^Kept:/.test(t.note || '') && !/L$/.test(t.id) && (st.who === 'both' || t.by === st.who) && (+t.at || Date.parse(t.d)) >= r.a && (+t.at || Date.parse(t.d)) < r.b).reduce((a, t) => a + Math.abs(+t.amt || 0), 0); } catch (e) { return 0; }
  }
  const top = (o, n) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n);
  function bars(o, n) {
    const t = top(o, n), mx = t.length ? t[0][1] : 1;
    return t.map(([k, v]) => '<div class="jb"><span>' + esc(k) + '</span><i><u style="width:' + Math.round(v / mx * 100) + '%"></u></i><em>' + v + '</em></div>').join('');
  }
  function insights(s, moved) {
    const out = [], tt = top(s.trig, 2), tp = top(s.parts, 1), td = top(s.days, 1);
    if (s.urges) out.push('You noted ' + s.urges + (s.urges === 1 ? ' urge' : ' urges') + ' to spend and held back ' + s.resisted + ' time' + (s.resisted === 1 ? '' : 's') + (s.urges ? ' (' + Math.round(s.resisted / s.urges * 100) + '%).' : '.'));
    if (tt.length) out.push('Your most common trigger' + (tt.length > 1 ? 's were' : ' was') + ' ' + tt.map(x => x[0].toLowerCase()).join(' and ') + '.');
    if (tp.length && s.urgeN >= 3) out.push('Urges come most often in the ' + tp[0][0].toLowerCase() + (td.length && td[0][1] >= 2 ? ', and most on ' + td[0][0] + 's' : '') + '. That is the time to have a plan (a snack at home, a walk, waiting ten minutes).');
    if (s.keptSum) out.push('Money kept by not spending: KES ' + fmt(s.keptSum) + '. That is real money still in your accounts' + (s.toSave ? '. You chose to move KES ' + fmt(s.toSave) + ' of it into savings' + (moved >= s.toSave ? ', and did.' : '; KES ' + fmt(moved) + ' has been logged as savings so far.') : '.'));
    if (s.impSum) out.push('Impulse buys came to KES ' + fmt(s.impSum) + '.');
    if (s.feel) out.push('On average you felt ' + FEEL[Math.round(s.feel) - 1][1].toLowerCase() + ' ' + FEEL[Math.round(s.feel) - 1][0] + ' about money.');
    return out;
  }
  function summaryHtml() {
    const r = range(st.per, st.off), s = stats(inView(notes())), moved = movedToSavings(r);
    if (!s.L.length) return '<div class="jempty"><b>Nothing to sum up for ' + esc(r.label.toLowerCase()) + '</b>Write a few notes and Kibubu will show your triggers, the times urges strike and the money you kept.</div>';
    const who = st.who === 'both' ? Object.keys(s.byWho).map(w => nameOf(w) + ' ' + s.byWho[w]).join(' · ') : nameOf(st.who);
    const ins = insights(s, moved);
    return '<div class="jsum"><div class="jbig"><h3>' + s.L.length + (s.L.length === 1 ? ' note' : ' notes') + ' · ' + esc(r.label) + '</h3><p>' + esc(who) + ' · written on ' + s.noteDays + (s.noteDays === 1 ? ' day' : ' days') + '</p></div>' +
      '<div class="jtiles">' +
        '<div class="jtile"><span>Urges held back</span><b>' + s.resisted + ' of ' + s.urges + '</b><small>resisted, out of all cravings, resisted and impulse notes</small></div>' +
        '<div class="jtile"><span>Money kept</span><b>KES ' + fmt(s.keptSum) + '</b><small>not spent; stays in your accounts</small></div>' +
        '<div class="jtile"><span>Moved to savings</span><b>KES ' + fmt(moved) + '</b><small>savings entries logged from notes</small></div>' +
        '<div class="jtile"><span>Impulse spending</span><b>KES ' + fmt(s.impSum) + '</b><small>' + s.c('impulse') + ' impulse ' + (s.c('impulse') === 1 ? 'buy' : 'buys') + '</small></div>' +
      '</div>' +
      (ins.length ? '<div class="jsec"><h4>What your notes say</h4><ul>' + ins.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul></div>' : '') +
      (Object.keys(s.trig).length ? '<div class="jsec"><h4>Triggers</h4>' + bars(s.trig, 6) + '</div>' : '') +
      (s.urgeN ? '<div class="jsec"><h4>When urges strike</h4>' + bars(Object.fromEntries(PARTS.map(p => [p[0], s.parts[p[0]] || 0]).filter(x => x[1])), 4) + (top(s.days, 1).length ? '<p style="margin:8px 0 0;color:var(--mute);font-size:13px">Busiest day: ' + top(s.days, 1)[0][0] + '</p>' : '') + '</div>' : '') +
      '<div class="jsec"><h4>Kinds of notes</h4>' + bars(Object.fromEntries(ORDER.map(t => [TYPES[t].i + ' ' + TYPES[t].n, s.c(t)]).filter(x => x[1])), 6) + '</div>' +
      '<button class="btn ghost jshare" id="jn-share">Share this summary</button></div>';
  }
  async function share() {
    const r = range(st.per, st.off), s = stats(inView(notes()));
    const txt = 'Kibubu money journal · ' + r.label + (st.who === 'both' ? '' : ' · ' + nameOf(st.who)) + '\n' + s.L.length + ' notes · urges held back ' + s.resisted + ' of ' + s.urges + ' · money kept KES ' + fmt(s.keptSum) + ' · impulse spending KES ' + fmt(s.impSum) + '\n' + insights(s, movedToSavings(r)).map(x => '• ' + x).join('\n');
    try { if (navigator.share) { await navigator.share({ title: 'Money journal', text: txt }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(txt); K().toast('Summary copied'); } catch (e) { K().toast('Could not share from here'); }
  }

  /* ---------------- write / edit ---------------- */
  function compose(n, pre) {
    if (!me()) return;
    const ed = !!n; n = n ? Object.assign({}, n) : Object.assign({ type: 'craving', trig: [], feel: 0, amt: '', kept: 'count', priv: false, txt: '' }, pre || {});
    const T = () => TYPES[n.type] || TYPES.reflect;
    K().dialog('<div class="jc"><h3>' + (ed ? 'Edit your note' : 'Money journal') + '</h3><p style="margin:0;color:var(--mute)">' + (ed ? 'Your partner will see it marked as edited.' : 'What happened with money? Honest notes help you spot patterns.') + '</p>' +
      '<div class="jtypes" id="jc-t">' + ORDER.map(k => '<button data-t="' + k + '" style="--jc:' + TYPES[k].c + '" aria-pressed="' + (k === n.type) + '"><i>' + TYPES[k].i + '</i>' + TYPES[k].n + '</button>').join('') + '</div>' +
      '<label class="jl" for="jc-txt" id="jc-q"></label><textarea id="jc-txt" maxlength="2000" placeholder="Example: Wanted something sweet. The supermarket was closed, so I had the snack at home instead of going to a restaurant.">' + esc(n.txt) + '</textarea>' +
      '<label class="jl">What set it off?</label><div class="jchips" id="jc-tr">' + TRIG.map(t => '<button data-tr="' + esc(t) + '" aria-pressed="' + (n.trig || []).includes(t) + '">' + esc(t) + '</button>').join('') + '</div>' +
      '<label class="jl">How do you feel about it?</label><div class="jfeel" id="jc-f">' + FEEL.map((f, i) => '<button data-f="' + (i + 1) + '" aria-pressed="' + (n.feel === i + 1) + '">' + f[0] + '<small>' + f[1] + '</small></button>').join('') + '</div>' +
      '<label class="jl" for="jc-amt" id="jc-al"></label><input id="jc-amt" type="number" inputmode="decimal" min="0" placeholder="Optional" value="' + (n.amt || '') + '">' +
      '<div class="jkept" id="jc-k"><label><input type="radio" name="jck" value="count"' + (n.kept !== 'save' ? ' checked' : '') + '><span><b>Just count it</b><small>Shows in your journal as money kept. Balances do not change, because no money moved.</small></span></label>' +
      '<label><input type="radio" name="jck" value="save"' + (n.kept === 'save' ? ' checked' : '') + '><span><b>Move it to savings</b><small>After saving the note, Kibubu opens a savings entry so you can really move it.</small></span></label></div>' +
      '<label class="jpriv"><input type="checkbox" id="jc-p"' + (n.priv ? ' checked' : '') + '><span>Only me<small>Your partner will not see this note. Otherwise it is shared, with your name on it.</small></span></label>' +
      '<div class="btns"><button class="btn red" id="jc-ok">' + (ed ? 'Save changes' : 'Save note') + '</button><button class="btn ghost" id="jc-x">Cancel</button></div></div>', closeD => {
      const sync = () => {
        $('jc-q').textContent = T().d + '. What happened?';
        $('jc-al').textContent = T().amt + ' (KES)';
        const a = +$('jc-amt').value || 0; $('jc-k').hidden = !(T().kept && a > 0);
      };
      sync();
      $('jc-amt').addEventListener('input', sync);
      $('jc-t').onclick = e => { const b = e.target.closest('[data-t]'); if (!b) return; n.type = b.dataset.t; $('jc-t').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); sync(); };
      $('jc-tr').onclick = e => { const b = e.target.closest('[data-tr]'); if (!b) return; const t = b.dataset.tr, on = (n.trig || []).includes(t); n.trig = on ? n.trig.filter(x => x !== t) : (n.trig || []).concat(t); b.setAttribute('aria-pressed', String(!on)); };
      $('jc-f').onclick = e => { const b = e.target.closest('[data-f]'); if (!b) return; n.feel = n.feel === +b.dataset.f ? 0 : +b.dataset.f; $('jc-f').querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(+x.dataset.f === n.feel))); };
      $('jc-x').onclick = closeD;
      setTimeout(() => $('jc-txt').focus(), 60);
      $('jc-ok').onclick = async () => {
        const txt = $('jc-txt').value.trim(), amt = Math.max(0, +$('jc-amt').value || 0);
        if (!txt && !amt && !(n.trig || []).length) { K().toast('Write a line, pick a trigger or add an amount'); return; }
        const k = document.querySelector('input[name=jck]:checked');
        const out = { who: ed ? n.who : me(), id: ed ? n.id : Date.now().toString(36) + Math.random().toString(36).slice(2, 6), at: ed ? n.at : Date.now(), type: n.type, txt, trig: n.trig || [], feel: n.feel || 0, amt, kept: TYPES[n.type].kept && amt > 0 ? (k ? k.value : 'count') : '', priv: $('jc-p').checked };
        if (n.tx) out.tx = n.tx; if (n.cat) out.cat = n.cat;
        if (ed) out.ed = Date.now();
        await save(out); closeD();
        K().toast(ed ? 'Note updated' : out.priv ? 'Saved. Only you can see it.' : 'Saved to your journal');
        draw(); drawHome();
        if (out.kept === 'save' && !(ed && n.kept === 'save')) setTimeout(() => {
          try { K().openNew({ type: 'Savings', amt: String(amt), note: 'Kept: ' + (txt || TYPES[out.type].n).slice(0, 60) }); K().toast('Pick the savings account, then Log it'); } catch (e) {}
        }, 350);
      };
    });
  }
  function del(key) {
    const n = notes().find(x => x.key === key); if (!n || n.who !== me()) return;
    K().dialog('<h3>Delete this note?</h3><p>The note disappears, and the journal shows that ' + esc(nameOf(n.who)) + ' deleted a note on this day. That keeps the journal honest for both of you.</p><div class="btns"><button class="btn red" id="jd-y">Delete note</button><button class="btn ghost" id="jd-n">Keep it</button></div>', closeD => {
      $('jd-n').onclick = closeD;
      $('jd-y').onclick = async () => { await save({ who: n.who, id: n.id, at: n.at, del: Date.now(), priv: n.priv }); closeD(); draw(); drawHome(); K().toast('Note deleted'); };
    });
  }

  /* ---------------- Home card ---------------- */
  function drawHome() {
    if (!me() || !$('v-home')) return;
    let card = $('jn-home');
    if (!card) {
      const fx = $('fx-home'); if (!fx) return;
      card = document.createElement('div'); card.id = 'jn-home'; card.className = 'jn-home';
      fx.parentElement.insertBefore(card, fx);
      card.addEventListener('click', e => { if (e.target.closest('#jh-w')) compose(); else if (e.target.closest('#jh-o')) open(card.dataset.week ? 'sum' : 'notes', card.dataset.week ? 'week' : null); });
    }
    const now = new Date(), h = now.getHours(), all = notes().filter(n => !n.del && visible(n));
    const todayMine = all.filter(n => n.who === me() && ymd(n.at) === ymd(now));
    const evening = h >= 19 && h < 23 && !todayMine.length;
    const week = now.getDay() === 0 && h >= 17;
    const last = all[0];
    let title = 'Money journal', sub = 'Cravings, wins, worries: one line at a time.';
    if (evening) { title = 'Evening check-in'; sub = 'How did money go today?'; }
    else if (week) { const r = range('week', 0), wk = all.filter(n => n.at >= r.a && n.at < r.b); title = 'Your week in notes'; sub = wk.length ? wk.length + (wk.length === 1 ? ' note' : ' notes') + ' this week. Take two minutes to look back.' : 'No notes this week yet. How did it go?'; }
    else if (todayMine.length) sub = todayMine.length + (todayMine.length === 1 ? ' note' : ' notes') + ' from you today.';
    card.dataset.week = week ? '1' : '';
    card.classList.toggle('hot', evening || week);
    const T = last && (TYPES[last.type] || TYPES.reflect);
    card.innerHTML = '<div class="jhh"><i>' + (evening ? '🌙' : week ? '📖' : '📝') + '</i><div><b>' + title + '</b><small>' + esc(sub) + '</small></div></div>' +
      (last && !evening ? '<p class="jhp"><em>' + esc(nameOf(last.who)) + ' · ' + T.i + ' ' + T.n + ':</em> ' + esc(last.txt || (last.trig || []).join(', ') || 'KES ' + fmt(last.amt)) + '</p>' : '') +
      '<div class="jhb"><button class="btn red" id="jh-w">Write a note</button><button class="btn ghost" id="jh-o">' + (week ? 'Review my week' : 'Open journal') + '</button></div>';
  }

  /* ---------------- prompt after unplanned spending ---------------- */
  let seen = null, started = 0;
  function watchSpending() {
    try {
      if (!me() || window.__kbSandbox || S().devAs || !$('lock').hidden) { seen = null; return; }
      const tx = K().allTx();
      if (!seen) { seen = new Set(tx.map(t => t.id)); started = Date.now(); return; }
      const fresh = tx.filter(t => !seen.has(t.id)); fresh.forEach(t => seen.add(t.id));
      if (!$('dlg').hidden || !$('sheet').hidden) { fresh.forEach(t => seen.delete(t.id)); return; }   // ask once the window is free
      const t = fresh.find(t => t.type === 'Expenses' && t.by === me() && !/L$/.test(t.id) && (+t.at || 0) >= started - 5000 && !/recon|Balance correction/i.test(t.note || ''));
      if (!t) return;
      const ym = t.d.slice(0, 7), plan = +(K().planOf(ym, 'Expenses') || {})[t.cat] || 0, act = +(K().agg(ym, 'Expenses') || {})[t.cat] || 0;
      const over = plan > 0 && act > plan, none = plan <= 0;
      if (!over && !none) return;
      const asked = LS.get('kibubu-jn-ask', {}), key = ymd(Date.now()) + '|' + t.cat;
      if (asked[key]) return; asked[key] = 1;
      LS.set('kibubu-jn-ask', Object.fromEntries(Object.entries(asked).filter(([k]) => k.slice(0, 10) >= ymd(Date.now() - 7 * 864e5))));
      K().dialog('<h3>' + (none ? 'Unplanned spending' : esc(t.cat) + ' went over its plan') + '</h3><p>' + (none ? 'KES ' + fmt(Math.abs(t.amt)) + ' on ' + esc(t.cat) + ', which has no budget this month.' : 'KES ' + fmt(act) + ' spent against a plan of KES ' + fmt(plan) + '.') + ' Want to note what led to it? Over time your journal shows what triggers spending.</p><div class="btns"><button class="btn red" id="ju-y">Write a note</button><button class="btn ghost" id="ju-n">Not now</button></div>', closeD => {
        $('ju-n').onclick = closeD;
        $('ju-y').onclick = () => { closeD(); setTimeout(() => compose(null, { type: 'impulse', amt: Math.abs(+t.amt || 0), tx: t.id, cat: t.cat, txt: '' }), 120); };
      });
    } catch (e) {}
  }

  /* ---------------- links from notifications: ?journal=new | week ---------------- */
  let linkDone = false;
  function fromLink() {
    if (linkDone || !me() || !$('lock').hidden) return;
    const q = new URLSearchParams(location.search), j = q.get('journal'); linkDone = true;
    if (!j) return;
    q.delete('journal'); try { history.replaceState(history.state, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } catch (e) {}
    setTimeout(() => j === 'new' ? compose() : open(j === 'week' ? 'sum' : 'notes', j === 'week' ? 'week' : null), 900);
  }

  let tick = 0;
  setInterval(() => {
    if (document.hidden) return;
    watchSpending(); fromLink();
    if (++tick % 10 === 0 || !$('jn-home')) drawHome();
    if (!me()) linkDone = false;
  }, 3000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) { drawHome(); draw(); } });
  try { KibubuGo.Cloud.on(() => { if (!panel.hidden) draw(); }); } catch (e) {}

  window.KJ = { open, close, compose, isOpen: () => !panel.hidden, notes, stats: () => stats(notes()), drawHome };
})();
