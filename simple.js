/* Kibubu 37.9 — Simple Home.
   Each person chooses Simple or Full (the old Home). Essie starts on Simple, Henry on Full.
   Simple Home: the balance card, one big Add button, four shortcuts each person picks, what needs them, the latest entries.
   Everything else lives on one More screen, grouped. Nothing is removed: Full brings back the old Home exactly.
   Stored per person in the synced settings as home:<who> = { mode, pins }. Phones only: the desktop layout is unchanged. */
(() => {
  const $ = id => document.getElementById(id);
  const K = () => window.K, S = () => window.K && K().S;
  const root = document.documentElement;
  const DEF = { essie: { mode: 'simple', pins: ['shop', 'goals', 'journal', 'pay'] }, henry: { mode: 'full', pins: ['stmt', 'report', 'assistant', 'sms'] } };
  const I = {
    budget: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    savings: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    history: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>',
    goals: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    shop: '<path d="M3 4h2l2.4 11h11L21 7H6.2"/><circle cx="9" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/>',
    rec: '<path d="M17 2l3 3-3 3"/><path d="M4 11V9a4 4 0 0 1 4-4h12"/><path d="M7 22l-3-3 3-3"/><path d="M20 13v2a4 4 0 0 1-4 4H4"/>',
    debts: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    pay: '<rect x="6" y="2.5" width="12" height="19" rx="3"/><path d="M10 6h4M12 17.5h.01"/>',
    sms: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    stmt: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 14l2 2 4-4"/>',
    calc: '<rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8 7h8M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>',
    report: '<path d="M4 20h16"/><rect x="5" y="11" width="3" height="6"/><rect x="10.5" y="7" width="3" height="10"/><rect x="16" y="4" width="3" height="13"/>',
    journal: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/><path d="M9 8h6"/>',
    assistant: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    ch: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>',
    looks: '<circle cx="12" cy="12" r="9"/><circle cx="8.5" cy="10" r="1.2"/><circle cx="12" cy="7.5" r="1.2"/><circle cx="15.5" cy="10" r="1.2"/><path d="M12 21a3 3 0 0 1 0-6h2"/>',
    excel: '<path d="M6 3h9l4 4v14H6z"/><path d="M9 11l5 6M14 11l-5 6"/>',
    pin: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
    hide: '<path d="M3 3l18 18"/><path d="M10.6 6.1A10 10 0 0 1 12 6c5 0 9 6 9 6a17 17 0 0 1-2.6 3.2M6.5 7.6C4.3 9.2 3 12 3 12s4 6 9 6a9 9 0 0 0 4.5-1.2"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    dev: '<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
    more: '<rect x="4" y="4" width="6" height="6" rx="1.5"/><rect x="14" y="4" width="6" height="6" rx="1.5"/><rect x="4" y="14" width="6" height="6" rx="1.5"/><rect x="14" y="14" width="6" height="6" rx="1.5"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    year: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M10 14l1.5 1.5L15 12"/>',
    star: '<path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z"/>'
  };
  const svg = (k, cls) => '<svg viewBox="0 0 24 24" aria-hidden="true"' + (cls ? ' class="' + cls + '"' : '') + '>' + I[k] + '</svg>';
  const tool = t => { const b = document.createElement('button'); b.dataset.tool = t; b.hidden = true; document.body.appendChild(b); b.click(); b.remove(); };
  const setp = k => { if (S().tab !== 'me') $('meav').click(); setTimeout(() => K().openSet(k), 60); };
  /* id, label, group, tint, open, who may see it */
  const ITEMS = [
    ['budget', 'Budget', 'Plan', '#3d7be0', () => K().go('budget')],
    ['savings', 'Savings', 'Plan', '#1f9d74', () => K().go('savings')],
    ['goals', 'Savings goals', 'Plan', '#1f9d74', () => tool('goals')],
    ['shop', 'Shopping list', 'Plan', '#d98a14', () => window.KS && KS.open()],
    ['rec', 'Regular bills', 'Plan', '#3d7be0', () => tool('rec')],
    ['debts', 'Bills & debts', 'Plan', '#c2410c', () => tool('debts')],
    ['pay', 'Pay with M-Pesa', 'Pay and check', '#2f9e44', () => window.KF && KF.payNow()],
    ['sms', 'M-Pesa SMS', 'Pay and check', '#2f9e44', () => window.KF && KF.smsReview ? KF.smsReview() : tool('sms')],
    ['stmt', 'Statement check', 'Pay and check', '#0f8b8d', () => tool('stmt')],
    ['calc', 'Calculator', 'Pay and check', '#6b7280', () => window.KC && KC.open()],
    ['history', 'History', 'Pay and check', '#6b7280', () => K().go('history')],
    ['report', 'Reports', 'Understand', '#7b61ff', () => tool('report')],
    ['journal', 'Money journal', 'Understand', '#7b61ff', () => window.KJ && KJ.open()],
    ['assistant', 'Ask Kibubu', 'Understand', '#d6336c', () => window.KA && KA.open()],
    ['year', 'Year in Kibubu', 'Understand', '#1f9d74', () => window.KY && KY.open()],
    ['ch', 'Challenges', 'Understand', '#d98a14', () => tool('ch')],
    ['looks', 'Look & theme', 'Me', '#d6336c', () => setp('theme')],
    ['pin', 'PIN & lock', 'Me', '#6b7280', () => setp('pin')],
    ['hide', 'Hide balances', 'Me', '#6b7280', () => K().openSet('balances')],
    ['excel', 'Excel workbook', 'Me', '#1f9d74', () => setp('excel')],
    ['settings', 'All settings', 'Me', '#6b7280', () => { if (S().tab !== 'me') $('meav').click(); }],
    ['dev', 'Health & tests', 'Me', '#111827', () => setp('dev'), 'owner']
  ];
  const GROUPS = ['Plan', 'Pay and check', 'Understand', 'Me'];
  const toast = m => { try { K().toast(m); } catch (e) {} };
  const visible = it => it[5] !== 'owner' || S().owner;

  /* ------------------------------------------------------------------ settings */
  function pref(w) {
    w = w || (S() && S().who); if (!w) return { mode: 'full', pins: [] };
    const x = ((S().set || {})['home:' + w] || {}).v, d = DEF[w] || DEF.henry;
    const o = { mode: x && (x.mode === 'simple' || x.mode === 'full') ? x.mode : d.mode, pins: x && Array.isArray(x.pins) ? x.pins.slice(0, 4) : d.pins.slice() };
    o.pins = o.pins.filter(p => ITEMS.some(it => it[0] === p && visible(it)));
    return o;
  }
  async function save(p) { await K().setSetting('home:' + S().who, { mode: p.mode, pins: p.pins }); apply(); }
  const isSimple = () => !!(S() && S().who) && !root.classList.contains('desk') && pref().mode === 'simple';

  /* ------------------------------------------------------------------ styles */
  const st = document.createElement('style');
  st.textContent = `
  #sh-home,#nav-more{display:none}
  html[data-home=simple] #sh-home{display:block}
  html[data-home=simple] #nav-more{display:grid}
  html[data-home=simple] nav.tabs button[data-go=savings]{display:none}
  html[data-home=simple] #v-home .stats,html[data-home=simple] #v-home .duo,html[data-home=simple] #quick,html[data-home=simple] #v-home h2.sec:has(+ #quick),
  html[data-home=simple] #fx-home .fx-tools,html[data-home=simple] #ai-home,html[data-home=simple] #jn-home,html[data-home=simple] #basenote,
  html[data-home=simple] #fx-home > .fx-card:not(.fx-mq):not(#hb-cash):not(:has(.fx-al)),
  html[data-home=simple] #svbub,html[data-home=simple] #edgetab{display:none!important}
  html[data-home=simple] #fx-home .fx-card:not(.fx-mq) .fx-al:nth-of-type(n+4){display:none}
  html[data-home=simple] #recent > .tx:nth-child(n+5){display:none}
  html[data-home=simple] #v-home h2.sec{font-size:22px}
  #sh-home .add{display:flex;align-items:center;justify-content:center;gap:10px;width:100%;min-height:58px;border-radius:20px;background:var(--red);color:var(--on-acc);font:800 19px/1 var(--fb);margin:4px 0 14px;box-shadow:0 8px 20px color-mix(in srgb,var(--red) 35%,transparent)}
  #sh-home .add svg{width:24px;height:24px;stroke:currentColor;stroke-width:3;fill:none;stroke-linecap:round}
  #sh-home .add:active{transform:scale(.98)}
  .sh-pins{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin:0 0 16px}
  .sh-pin{display:flex;align-items:center;gap:10px;min-height:60px;padding:10px 12px;border-radius:18px;text-align:left;color:var(--ink);font-weight:700;font-size:15px;line-height:1.2;
    background:color-mix(in srgb,var(--t) 15%,var(--card));box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--t) 22%,transparent)}
  .sh-pin svg,.mo-it svg{width:24px;height:24px;flex:none;stroke:var(--t);stroke-width:2;fill:none;stroke-linecap:round;stroke-linejoin:round}
  .sh-pin:active,.mo-it:active{transform:scale(.97)}
  .sh-pin.edit{justify-content:center;background:transparent;box-shadow:inset 0 0 0 1.5px var(--line);color:var(--mute);font-weight:600;font-size:14px}
  #nav-more svg{width:24px;height:24px}
  #morep{position:fixed;inset:0;z-index:40;background:var(--bg);color:var(--ink);overflow-y:auto;padding:0 16px calc(28px + env(safe-area-inset-bottom));-webkit-overflow-scrolling:touch}
  #morep[hidden]{display:none}
  #morep header{position:sticky;top:0;z-index:2;display:flex;align-items:center;justify-content:space-between;gap:10px;background:var(--bg);padding:calc(14px + env(safe-area-inset-top)) 0 10px}
  #morep header b{font:900 40px/1 var(--fh)}
  #morep header button{width:44px;height:44px;border-radius:50%;background:var(--card);font-size:18px}
  .mo-lay{display:grid;grid-template-columns:1fr 1fr;gap:4px;padding:4px;border-radius:16px;background:var(--card);margin:4px 0 6px}
  .mo-lay button{min-height:46px;border-radius:12px;font-weight:700;font-size:15px;color:var(--mute)}
  .mo-lay button[aria-pressed=true]{background:var(--bg);color:var(--ink);box-shadow:0 1px 4px rgba(0,0,0,.12)}
  .mo-note{margin:0 2px 8px;font-size:13px;color:var(--mute)}
  .mo-g{margin:18px 2px 8px;font-size:14px;font-weight:700;color:var(--mute)}
  .mo-gr{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px}
  .mo-it{position:relative;display:flex;align-items:center;gap:10px;min-height:58px;padding:10px 40px 10px 12px;border-radius:16px;text-align:left;font-weight:600;font-size:15px;line-height:1.2;color:var(--ink);background:var(--card)}
  .mo-pin{position:absolute;right:4px;top:50%;translate:0 -50%;width:36px;height:36px;border-radius:50%;display:grid;place-items:center}
  .mo-pin svg{width:18px;height:18px;stroke:var(--mute);stroke-width:2;fill:none}
  .mo-pin[aria-pressed=true] svg{fill:var(--red);stroke:var(--red)}
  .mo-pins-on .mo-it{box-shadow:inset 0 0 0 1.5px var(--line)}
  @media (prefers-reduced-motion:reduce){.sh-pin:active,.mo-it:active,#sh-home .add:active{transform:none}}
  `;
  document.head.appendChild(st);

  /* ------------------------------------------------------------------ Home block + nav */
  function mount() {
    if (!$('sh-home') && $('hero')) {
      const box = document.createElement('div'); box.id = 'sh-home';
      box.innerHTML = '<button class="add" id="sh-add">' + svg('plus') + 'Add money in or out</button><div class="sh-pins" id="sh-pins" role="group" aria-label="My shortcuts"></div>';
      $('hero').insertAdjacentElement('afterend', box);
      box.addEventListener('click', e => {
        if (e.target.closest('#sh-add')) return $('addbtn').click();
        const p = e.target.closest('[data-pin]'); if (!p) return;
        if (p.dataset.pin === '+') return open(true);
        const it = ITEMS.find(x => x[0] === p.dataset.pin); if (it) it[4]();
      });
    }
    if (!$('nav-more') && $('tabs')) {
      const b = document.createElement('button'); b.id = 'nav-more'; b.setAttribute('aria-label', 'More: every feature');
      b.innerHTML = svg('more') + 'More'; b.onclick = () => open(false);
      $('tabs').appendChild(b);
    }
  }
  function drawPins() {
    const el = $('sh-pins'); if (!el) return;
    const pins = pref().pins.map(id => ITEMS.find(x => x[0] === id)).filter(Boolean);
    const key = pins.map(p => p[0]).join(',');
    if (el.dataset.k === key) return; el.dataset.k = key;
    el.innerHTML = pins.map(it => '<button class="sh-pin" data-pin="' + it[0] + '" style="--t:' + it[3] + '">' + svg(it[0]) + '<span>' + it[1] + '</span></button>').join('')
      + (pins.length < 4 ? '<button class="sh-pin edit" data-pin="+">+ Add a shortcut</button>' : '');
  }
  function apply() {
    mount();
    const on = isSimple();
    if (on) root.dataset.home = 'simple'; else delete root.dataset.home;
    if (on) drawPins();
    if (P && !P.hidden) draw();
  }

  /* ------------------------------------------------------------------ More screen */
  let P = null, pinMode = false;
  function build() {
    P = document.createElement('div'); P.id = 'morep'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Everything in Kibubu');
    document.body.appendChild(P);
    P.addEventListener('click', async e => {
      if (e.target.closest('#mo-x')) return close();
      const lay = e.target.closest('[data-lay]');
      if (lay) { const p = pref(); if (p.mode !== lay.dataset.lay) { p.mode = lay.dataset.lay; await save(p); toast(p.mode === 'simple' ? 'Simple Home is on' : 'Back to the full Home'); if (p.mode === 'full') close(); } return; }
      const pin = e.target.closest('[data-pinx]');
      if (pin) {
        const p = pref(), id = pin.dataset.pinx, i = p.pins.indexOf(id);
        if (i >= 0) p.pins.splice(i, 1);
        else { if (p.pins.length >= 4) { toast('Four shortcuts at most. Unpin one first.'); return; } p.pins.push(id); }
        await save(p); draw(); return;
      }
      const it = e.target.closest('[data-it]');
      if (it) { const x = ITEMS.find(y => y[0] === it.dataset.it); close(); if (x) setTimeout(x[4], 30); }
    });
  }
  function draw() {
    const p = pref(), simple = p.mode === 'simple';
    let h = '<header><b>More</b><button id="mo-x" aria-label="Close">✕</button></header>'
      + '<div class="mo-lay" role="group" aria-label="Home layout"><button data-lay="simple" aria-pressed="' + simple + '">Simple Home</button><button data-lay="full" aria-pressed="' + !simple + '">Full Home</button></div>'
      + '<p class="mo-note">' + (simple ? (pinMode ? 'Tap the star to choose up to four shortcuts for your Home.' : 'Your Home shows the essentials. Tap the star on any feature to put it on your Home.') : 'Full Home shows everything, as before. Switch to Simple any time.') + '</p>';
    GROUPS.forEach(g => {
      const L = ITEMS.filter(it => it[2] === g && visible(it)); if (!L.length) return;
      h += '<div class="mo-g">' + g + '</div><div class="mo-gr">' + L.map(it => {
        const on = p.pins.includes(it[0]);
        return '<button class="mo-it" data-it="' + it[0] + '" style="--t:' + it[3] + '">' + svg(it[0]) + '<span>' + it[1] + '</span>'
          + (simple ? '<span class="mo-pin" role="button" tabindex="0" data-pinx="' + it[0] + '" aria-pressed="' + on + '" aria-label="' + (on ? 'Remove ' : 'Put ') + it[1] + (on ? ' from' : ' on') + ' my Home">' + svg('star') + '</span>' : '') + '</button>';
      }).join('') + '</div>';
    });
    P.innerHTML = h; P.classList.toggle('mo-pins-on', pinMode);
  }
  function open(pins) { if (!P) build(); pinMode = !!pins; draw(); P.hidden = false; P.scrollTop = 0; }
  function close() { if (P) P.hidden = true; pinMode = false; }
  function chooser() { open(false); }

  /* first time on Simple: one short line so nobody feels lost */
  function hello() {
    if (!isSimple()) return;
    const k = 'kibubu-simple-hi-' + S().who; try { if (localStorage.getItem(k)) return; localStorage.setItem(k, '1'); } catch (e) { return; }
    setTimeout(() => toast('A simpler Home. Every feature is under More, and you can switch back there any time.'), 1200);
  }

  let last = '';
  setInterval(() => {
    if (!K()) return;
    const sig = (S().who || '') + '|' + JSON.stringify(((S().set || {})['home:' + S().who] || {}).v || '') + '|' + root.classList.contains('desk') + '|' + !!S().owner;
    if (sig !== last) { last = sig; apply(); hello(); }
    if (!S().who && P && !P.hidden) close();
  }, 700);

  window.KU = { open, close, isOpen: () => !!P && !P.hidden, apply, pref, chooser, isSimple, label: () => pref().mode === 'simple' ? 'Simple' : 'Full', _items: ITEMS };
})();
