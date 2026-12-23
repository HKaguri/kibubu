/* Kibubu shopping lists + edge drawer (Kibubu 28)
   Lists: Supermarket (Henry), Sokoni, Essie's personal (counts as supermarket), Medication.
   Shared, synced setting "shop". Either person can edit; saving asks first, then the other
   person is notified (Apps Script). From the month a list is saved, its totals become the
   monthly budget for Supermarket Shopping, Soko Shopping and Medication.  Exposed as window.KS. */
(() => {
  'use strict';
  const K = window.K; if (!K) return;
  const $ = id => document.getElementById(id), esc = K.esc, S = () => K.S;
  const SEED = {"super":[{"n":"Washing Detergent Doffi / half kg","q":2.0,"p":75.0,"m":1.0,"g":"Essential"},{"n":"Tissue 10 Pack + 10 Pack","q":1.0,"p":150.0,"m":1.0,"g":"Essential"},{"n":"Toothpaste Pepsodent 65g","q":1.0,"p":89.0,"m":1.0,"g":"Essential"},{"n":"Cleanox 500ml","q":1.0,"p":80.0,"m":1.0,"g":"Essential"},{"n":"Rosy Air Freshener (Lavender & Chamomile) 300ml","q":1.0,"p":195.0,"m":2.0,"g":"Essential"},{"n":"Royco Cubes Beef 40cubes","q":1.0,"p":200.0,"m":1.0,"g":"Essential"},{"n":"Royco Beef Mchuzi Mix Powder 170g","q":1.0,"p":100.0,"m":1.0,"g":"Essential"},{"n":"Curry Powder Satchet 100g","q":1.0,"p":70.0,"m":1.0,"g":"Essential"},{"n":"Salt 500g","q":1.0,"p":22.0,"m":1.0,"g":"Essential"},{"n":"Sugar 1kg","q":1.0,"p":140.0,"m":1.0,"g":"Essential"},{"n":"Milk 500ml","q":16.0,"p":70.0,"m":1.0,"g":"Essential"},{"n":"Maize Flour Ndovu 2kg","q":2.0,"p":127.0,"m":1.0,"g":"Essential"},{"n":"Ajab 1Kg flour","q":1.0,"p":87.0,"m":1.0,"g":"Essential"},{"n":"Meta Bar Soap 800g","q":1.0,"p":135.0,"m":1.0,"g":"Essential"},{"n":"Zuri Bathing Soap","q":1.0,"p":89.0,"m":1.0,"g":"Essential"},{"n":"Sokoni Steel Wool 5*20Gm","q":1.0,"p":40.0,"m":1.0,"g":"Essential"},{"n":"Kericho Gold Pure Kenya Tea 250g","q":1.0,"p":200.0,"m":1.0,"g":"Essential"},{"n":"Safisha Lavender 500ml","q":1.0,"p":220.0,"m":1.0,"g":"Essential"},{"n":"Scouring Powder","q":1.0,"p":120.0,"m":1.0,"g":"Essential"},{"n":"Cooking Oil 1Ltr","q":2.0,"p":260.0,"m":1.0,"g":"Essential"},{"n":"Vaseline Blue Seal Petroleum Jelly For Men Cooling 45ml","q":0.0,"p":85.0,"m":1.0,"g":"Essential"},{"n":"Club Soda 2L","q":2.0,"p":179.0,"m":1.0,"g":"Non-essential"},{"n":"kripsii chilli lemon crisps 250g","q":8.0,"p":45.0,"m":1.0,"g":"Non-essential"},{"n":"Mandazi / Buns","q":10.0,"p":65.0,"m":1.0,"g":"Non-essential"},{"n":"Bread","q":10.0,"p":65.0,"m":1.0,"g":"Non-essential"},{"n":"Biscuits","q":0.0,"p":35.0,"m":1.0,"g":"Non-essential"},{"n":"Farmers Choice Smokies","q":2.0,"p":245.0,"m":1.0,"g":"Non-essential"},{"n":"Meat / Chicken","q":4.0,"p":280.0,"m":1.0,"g":"Non-essential"},{"n":"Tomato Sauce","q":1.0,"p":60.0,"m":1.0,"g":"Non-essential"},{"n":"Eggs","q":30.0,"p":15.0,"m":1.0,"g":"Non-essential"}],"soko":[{"n":"Tomatoes","q":4.0,"p":100.0},{"n":"Potatoes For Chips Kasukus","q":2.0,"p":150.0},{"n":"Potatoes For Daily Use","q":5.0,"p":100.0},{"n":"Onions/kg","q":2.0,"p":80.0},{"n":"Hoho","q":4.0,"p":10.0},{"n":"Dania","q":10.0,"p":10.0},{"n":"Garlic","q":3.0,"p":20.0},{"n":"Ginger","q":4.0,"p":30.0},{"n":"Lemons","q":8.0,"p":10.0},{"n":"Cabbages","q":4.0,"p":20.0},{"n":"Peas","q":1.0,"p":100.0},{"n":"Skuma Wiki","q":4.0,"p":30.0}],"essie":[{"n":"Rosapharm Antiseptic Liquid 100Ml","q":1.0,"p":143.0,"m":1.0},{"n":"Softcare Maxi Thick Sanitary Pads 8-S","q":2.0,"p":75.0,"m":1.0},{"n":"Nice & Lovely Jelly In Cream Ultra Nourishing Coconut 60G","q":1.0,"p":180.0,"m":1.0},{"n":"Downy","q":8.0,"p":20.0,"m":1.0},{"n":"Hair olive oil","q":1.0,"p":80.0,"m":1.0}],"meds":[{"n":"Head Pain Killer","q":10.0,"p":10.0},{"n":"Flagyl","q":10.0,"p":5.0},{"n":"Ponstan Pain Killer","q":3.0,"p":30.0}]};
  const LISTS = [
    ['super', 'Supermarket', 'Supermarket Shopping', true],
    ['soko', 'Sokoni', 'Soko Shopping', false],
    ['essie', 'Essie\'s personal', 'Supermarket Shopping', true],
    ['meds', 'Medication', 'Medication', false]
  ];
  const SEED_FROM = '2027-01';
  const DEF_OWNER = { super: 'henry', soko: 'essie', essie: 'essie', meds: 'essie' };
  const ownerOf = (it, k) => it.w === 'henry' || it.w === 'essie' ? it.w : DEF_OWNER[k];
  const pname = w => (K.PEOPLE[w] || {}).name || w;
  const kes = v => 'KES ' + (Math.round(v * 100) / 100).toLocaleString('en-KE');
  const n0 = v => { const x = parseFloat(String(v == null ? '' : v).replace(/,/g, '')); return isFinite(x) ? x : 0; };
  const uid = () => 'i' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  const clone = o => JSON.parse(JSON.stringify(o));
  const LS = { get(k, d) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };

  /* ------------------------------------------------------------------ data */
  let seedCache = null;
  function saved() {
    const x = (S().set || {}).shop;
    if (x && x.v && x.v.lists) return x;
    if (!seedCache) { const lists = {}; Object.keys(SEED).forEach(k => lists[k] = SEED[k].map((i, j) => Object.assign({ id: 's-' + k + '-' + j }, i))); seedCache = { v: { lists, from: SEED_FROM }, at: 0, by: '' }; }
    return seedCache;
  }
  const per = (it, multi) => n0(it.q) * n0(it.p) / (multi ? Math.max(1, n0(it.m) || 1) : 1);
  const listTotal = (lists, key) => { const L = LISTS.find(x => x[0] === key); return (lists[key] || []).reduce((a, it) => a + per(it, L[3]), 0); };
  const totals = lists => ({ 'Supermarket Shopping': listTotal(lists, 'super') + listTotal(lists, 'essie'), 'Soko Shopping': listTotal(lists, 'soko'), 'Medication': listTotal(lists, 'meds') });
  function byPerson(lists) { const o = { henry: 0, essie: 0 }; LISTS.forEach(([k, , , multi]) => (lists[k] || []).forEach(it => o[ownerOf(it, k)] += per(it, multi))); return o; }
  function planFor(ym) { const s = saved().v; if (!s.from || ym < s.from) return {}; const t = totals(s.lists); Object.keys(t).forEach(k => t[k] = Math.round(t[k] * 100) / 100); return t; }
  const covers = (ym, cat) => { const s = saved().v; return !!s.from && ym >= s.from && ['Supermarket Shopping', 'Soko Shopping', 'Medication'].includes(cat); };

  /* ------------------------------------------------------------------ styles */
  const css = document.createElement('style');
  css.textContent = `
  #edgetab{position:fixed;right:0;bottom:calc(96px + env(safe-area-inset-bottom));z-index:25;width:16px;height:84px;border-radius:12px 0 0 12px;background:color-mix(in srgb,var(--ink) 78%,transparent);box-shadow:-2px 4px 16px rgba(0,0,0,.25);display:grid;place-items:center;padding:0;touch-action:none}
  #edgetab::before{content:"";width:4px;height:34px;border-radius:4px;background:var(--bg);opacity:.85}
  #edgetab[hidden]{display:none}
  #edgescrim{position:fixed;inset:0;z-index:57;background:rgba(0,0,0,.25)}
  #edgescrim[hidden]{display:none}
  #edgepanel{position:fixed;right:10px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:58;width:108px;padding:12px 8px;border-radius:24px;background:color-mix(in srgb,var(--card) 92%,transparent);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 16px 40px rgba(0,0,0,.35),inset 0 0 0 1px var(--line);display:grid;gap:10px;transform-origin:right bottom;animation:edgein .22s cubic-bezier(.2,.8,.2,1)}
  #edgepanel[hidden]{display:none}
  @keyframes edgein{from{opacity:0;transform:translateX(30px) scale(.96)}to{opacity:1;transform:none}}
  #edgepanel button{display:grid;justify-items:center;gap:6px;padding:8px 4px;border-radius:16px;color:var(--ink);font-size:12px;font-weight:600;position:relative}
  #edgepanel button:active{background:var(--bg)}
  #edgepanel .eic{width:52px;height:52px;border-radius:16px;display:grid;place-items:center;font-size:26px;background:var(--bg);box-shadow:inset 0 0 0 1px var(--line)}
  #edgepanel .eic svg{width:26px;height:26px;fill:none;stroke:var(--red);stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
  #edgepanel .ebadge{position:absolute;top:2px;right:14px;min-width:18px;height:18px;border-radius:9px;background:var(--red);color:var(--on-acc,#111);font-size:11px;line-height:18px;padding:0 4px}
  #shopp{position:fixed;inset:0;z-index:56;background:var(--bg);color:var(--ink);display:flex;flex-direction:column;padding:env(safe-area-inset-top) 0 env(safe-area-inset-bottom)}
  #shopp[hidden]{display:none}
  #shopp header{display:flex;align-items:center;gap:10px;padding:14px 16px 4px}
  #shopp header b{font:800 26px/1 var(--fh);flex:1;letter-spacing:-.01em}
  #shopp header button{width:40px;height:40px;border-radius:50%;background:var(--card);font-size:18px;color:var(--ink)}
  .shtabs{display:flex;gap:8px;overflow-x:auto;padding:8px 16px 10px;scrollbar-width:none;flex:none}.shtabs::-webkit-scrollbar{display:none}
  .shtabs button{flex:none;display:grid;text-align:left;min-height:52px;padding:6px 14px;border-radius:16px;background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
  .shtabs button b{font-size:14px}.shtabs button small{font-size:12px;color:var(--mute);font-variant-numeric:tabular-nums}
  .shtabs button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}.shtabs button[aria-pressed=true] small{color:var(--bg);opacity:.75}
  .shbody{flex:1;overflow-y:auto;padding:2px 16px 24px;overscroll-behavior:contain}
  .shsum{background:var(--card);border-radius:18px;padding:14px;box-shadow:inset 0 0 0 1px var(--line);margin-bottom:12px;font-size:14px;line-height:1.5}
  .shsum b{font-variant-numeric:tabular-nums}.shsum small{display:block;color:var(--mute);font-size:12px;margin-top:4px}
  .shgrp{font:600 12px/1 var(--fb);text-transform:uppercase;letter-spacing:.12em;color:var(--mute);margin:16px 0 6px;display:flex;justify-content:space-between}
  .shit{display:flex;align-items:center;gap:10px;padding:10px 2px;border-bottom:1px solid var(--line)}
  .shit input[type=checkbox]{width:22px;height:22px;flex:none;accent-color:var(--red)}
  .shit .nm{flex:1;min-width:0;text-align:left;color:var(--ink);padding:0}
  .shit .nm b{display:block;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .shit .nm small{color:var(--mute);font-size:12.5px;font-variant-numeric:tabular-nums}
  .shit .am{font-weight:700;font-variant-numeric:tabular-nums;font-size:15px;white-space:nowrap}
  .shit.done .nm b{color:var(--red)}
  .shit.chg{background:color-mix(in srgb,var(--red) 7%,transparent);border-radius:10px}
  .shed{display:grid;grid-template-columns:1fr 1fr;gap:8px;padding:10px;margin:6px 0 10px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line)}
  .shed label{display:grid;gap:4px;font-size:12px;color:var(--mute);font-weight:600}.shed label.w{grid-column:span 2}
  .shed input,.shed select{min-height:42px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:600 16px/1 var(--fb);padding:0 10px;width:100%;box-sizing:border-box}
  .shed .row{grid-column:span 2;display:flex;gap:8px}.shed .row button{flex:1;min-height:42px;border-radius:10px;font-weight:600;box-shadow:inset 0 0 0 1px var(--line);color:var(--ink)}
  .shed .row .del{color:var(--neg,#c2362b)}
  .shadd{width:100%;min-height:46px;margin:12px 0;border-radius:12px;font-weight:600;box-shadow:inset 0 0 0 1px var(--line);color:var(--ink)}
  .shbar{flex:none;display:flex;gap:10px;align-items:center;padding:12px 16px;border-top:1px solid var(--line);background:var(--bg)}
  .shbar span{flex:1;font-size:13px;color:var(--mute);line-height:1.35}.shbar span b{color:var(--ink)}
  .shbar button{min-height:46px;padding:0 16px;border-radius:12px;font-weight:700}
  .shbar .pri{background:var(--red);color:var(--on-acc,#111)}.shbar .sec{box-shadow:inset 0 0 0 1px var(--line);color:var(--ink)}
  .shprog{display:block;height:4px;border-radius:4px;background:var(--line);margin:6px 0 3px;overflow:hidden}.shprog i{display:block;height:100%;background:var(--red);border-radius:4px}
  .shpt{display:block;font-size:12px;color:var(--mute)}
  .shit.full .nm b{opacity:.6}
  .shtoday{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin:-2px 0 8px 32px;padding:8px 10px;border-radius:12px;background:color-mix(in srgb,var(--red) 8%,var(--card));font-size:13px;color:var(--mute)}
  .shtoday button{width:34px;height:34px;border-radius:50%;background:var(--bg);color:var(--ink);font-size:18px;font-weight:700;box-shadow:inset 0 0 0 1px var(--line)}
  .shtoday input{width:58px;min-height:34px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:700 15px/1 var(--fb);text-align:center;padding:0 4px}
  .shtoday b{margin-left:auto;color:var(--ink);font-size:14px}
  .shtoday small{flex-basis:100%;font-size:12px;line-height:1.35}
  #shopp.field .shtabs{display:none}
  .fsum{position:sticky;top:0;z-index:2;background:var(--card);border-radius:18px;padding:14px;margin:4px 0 10px;box-shadow:0 8px 20px -12px rgba(0,0,0,.35),inset 0 0 0 1px var(--line)}
  .ftop{display:flex;justify-content:space-between;align-items:flex-end;gap:10px}
  .ftop label{display:grid;gap:4px;font-size:12px;font-weight:600;color:var(--mute)}
  .ftop label span{display:flex;align-items:center;gap:6px;color:var(--ink);font-weight:700}
  .ftop input{width:110px;min-height:40px;border-radius:10px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:700 18px/1 var(--fb);padding:0 8px}
  .fleft{text-align:right}.fleft small{display:block;font-size:12px;font-weight:600;color:var(--mute);text-transform:uppercase;letter-spacing:.08em}
  .fleft b{font:700 clamp(28px,8vw,36px)/1 var(--fh);font-variant-numeric:tabular-nums;transition:color .2s}
  .fleft.neg b{color:var(--neg,#c2362b)}
  .fbar{height:6px;border-radius:6px;background:var(--line);margin:12px 0 8px;overflow:hidden}.fbar i{display:block;height:100%;background:var(--red);border-radius:6px;transition:width .35s cubic-bezier(.2,.8,.2,1)}
  .fline{margin:2px 0;font-size:13px;color:var(--mute)}.fline b{color:var(--ink)}.fline s{opacity:.6}
  .fld{display:flex;align-items:flex-start;gap:12px;padding:12px 2px;border-bottom:1px solid var(--line)}
  .fcart{flex:none;width:34px;height:34px;border-radius:50%;box-shadow:inset 0 0 0 2px var(--line);font:800 18px/1 var(--fb);color:var(--on-acc,#111);transition:transform .15s}
  .fld.on .fcart{background:var(--red);box-shadow:none;animation:fpop .25s cubic-bezier(.2,.8,.2,1)}
  @keyframes fpop{50%{transform:scale(1.18)}}
  .fn{flex:1;min-width:0}.fn b{display:block;font-size:15.5px}.fn small{color:var(--mute);font-size:12.5px}
  .fld.on .fn > b{text-decoration:line-through;text-decoration-color:color-mix(in srgb,var(--ink) 40%,transparent)}
  .fgot{display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-top:8px;font-size:13px;color:var(--mute)}
  .fgot button{width:32px;height:32px;border-radius:50%;background:var(--card);color:var(--ink);font-size:17px;font-weight:700;box-shadow:inset 0 0 0 1px var(--line)}
  .fgot input{width:56px;min-height:32px;border-radius:8px;border:1px solid var(--line);background:var(--bg);color:var(--ink);font:700 15px/1 var(--fb);text-align:center}
  .fam{font-size:15px;font-variant-numeric:tabular-nums;white-space:nowrap;padding-top:6px}
  .fld:not(.on) .fam{color:var(--mute);font-weight:600}
  .fhint{font-size:12.5px;color:var(--mute);line-height:1.45;margin:14px 0}
  .shbar button:disabled{opacity:.45}
  .shchg{max-height:40vh;overflow:auto;margin:8px 0 12px;padding-left:18px;font-size:14px;line-height:1.5}
  `;
  document.head.appendChild(css);

  /* ------------------------------------------------------------------ edge drawer */
  const SVG = {
    shop: '<svg viewBox="0 0 24 24"><path d="M3 4h2.2l2.1 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6.2"/><circle cx="10" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg>',
    calc: '<svg viewBox="0 0 24 24"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5v3.5M8.5 18h.01M12 18h.01"/></svg>'
  };
  const tabBtn = document.createElement('button'); tabBtn.id = 'edgetab'; tabBtn.hidden = true; tabBtn.setAttribute('aria-label', 'Open shortcuts: shopping lists and calculator');
  const scrim = document.createElement('div'); scrim.id = 'edgescrim'; scrim.hidden = true;
  const panel = document.createElement('div'); panel.id = 'edgepanel'; panel.hidden = true; panel.setAttribute('role', 'menu');
  document.body.append(tabBtn, scrim, panel);
  const serious = () => document.documentElement.hasAttribute('data-ui');
  function drawPanel() {
    const n = ticked().length;
    panel.innerHTML = '<button role="menuitem" data-e="shop"><span class="eic">' + (serious() ? SVG.shop : '🛒') + '</span>Shopping' + (n ? '<i class="ebadge">' + n + '</i>' : '') + '</button><button role="menuitem" data-e="calc"><span class="eic">' + (serious() ? SVG.calc : '🧮') + '</span>Calculator</button>';
  }
  const openEdge = () => { drawPanel(); panel.hidden = false; scrim.hidden = false; };
  const closeEdge = () => { panel.hidden = true; scrim.hidden = true; };
  tabBtn.onclick = openEdge; scrim.onclick = closeEdge;
  let sx = null; tabBtn.addEventListener('pointerdown', e => { sx = e.clientX; });
  addEventListener('pointerup', e => { if (sx !== null && sx - e.clientX > 20) openEdge(); sx = null; });
  panel.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; closeEdge(); if (b.dataset.e === 'calc') window.KC && KC.open(); else open(); });
  function sync() { tabBtn.hidden = !S().who || !$('lock').hidden; if (tabBtn.hidden) closeEdge(); }

  /* ------------------------------------------------------------------ shopping panel */
  const P = document.createElement('div'); P.id = 'shopp'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Shopping lists');
  P.innerHTML = '<header><b>Shopping</b><button id="sh-x" aria-label="Close">✕</button></header><div class="shtabs" id="sh-tabs"></div><div class="shbody" id="sh-body"></div><div class="shbar" id="sh-bar"></div>';
  document.body.appendChild(P);
  let cur = 'super', draft = null, editing = null;
  const tkKey = k => 'kibubu-shoptick-' + k, PK = 'kibubu-shoppick2';
  function pickMap() {
    let m = LS.get(PK, null); if (m) return m;
    m = {}; LISTS.forEach(([k]) => { const ids = LS.get(tkKey(k), []); if (ids.length) { m[k] = {}; ids.forEach(id => m[k][id] = {}); } LS.set(tkKey(k), []); });
    LS.set(PK, m); return m;
  }
  const ticked = k => k ? Object.keys(pickMap()[k] || {}) : LISTS.flatMap(([kk]) => Object.keys(pickMap()[kk] || {}));
  function setPick(k, id, val) { const m = pickMap(); m[k] = m[k] || {}; if (val === null) delete m[k][id]; else m[k][id] = Object.assign(m[k][id] || {}, val); LS.set(PK, m); }
  const clearPicks = () => LS.set(PK, {});
  /* ---------- purchases this month: each phone writes its own key, both are merged ---------- */
  const ymNow = () => K.todayStr().slice(0, 7);
  function buys(ym) { const o = {}; ['henry', 'essie'].forEach(w => { const x = ((S().set || {})['shopbuys:' + (ym || ymNow()) + ':' + w] || {}).v || {}; Object.keys(x).forEach(id => (o[id] = o[id] || []).push(...x[id])); }); return o; }
  const boughtQ = (b, id) => (b[id] || []).reduce((a, x) => a + n0(x.q), 0);
  const boughtKes = (b, id) => (b[id] || []).reduce((a, x) => a + n0(x.q) * n0(x.p), 0);
  const lastPaid = (id) => { let best = null; Object.keys(S().set || {}).filter(k => k.startsWith('shopbuys:')).forEach(k => (((S().set[k] || {}).v || {})[id] || []).forEach(x => { if (!best || x.t > best.t) best = x; })); return best ? n0(best.p) : null; };
  function pickOf(k, it, b) {
    const v = (pickMap()[k] || {})[it.id]; if (!v) return null;
    const left = n0(it.q) - boughtQ(b, it.id), lp = lastPaid(it.id);
    const q = v.q !== undefined ? n0(v.q) : (left > 0 ? left : 1);
    return { q, p: v.p !== undefined ? n0(v.p) : (lp !== null ? lp : n0(it.p)), left, cart: !!v.cart, got: v.got !== undefined ? n0(v.got) : q };
  }
  async function recordBuys(pk, d) {
    const ym = d.slice(0, 7), me = S().who, key = 'shopbuys:' + ym + ':' + me, mine = clone(((S().set || {})[key] || {}).v || {});
    pk.forEach(x => (mine[x.it.id] = mine[x.it.id] || []).push({ q: x.q, p: x.p, d, t: Date.now() }));
    await K.setSetting(key, mine);
  }
  const dirty = () => draft && JSON.stringify(draft) !== JSON.stringify(saved().v.lists);
  let field = false;
  function open(k, inField) { if (k) cur = k; draft = clone(saved().v.lists); editing = null; field = !!inField && picks().length > 0; P.hidden = false; draw(); }
  function close() {
    if (field) { field = false; draw(); return; }
    if (dirty()) { K.dialog('<h3>Leave without saving?</h3><p>Your changes to the shopping lists are not saved yet.</p><div class="btns"><button class="btn red" id="sl-s">Save changes</button><button class="btn ghost" id="sl-d">Discard</button></div>', c => { $('sl-s').onclick = () => { c(); confirmSave(); }; $('sl-d').onclick = () => { c(); draft = null; P.hidden = true; }; }); return; }
    draft = null; P.hidden = true;
  }
  $('sh-x').onclick = close;
  $('sh-tabs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { cur = b.dataset.l; editing = null; draw(); } });
  function draw() {
    P.classList.toggle('field', field); P.querySelector('header b').textContent = field ? 'Shopping now' : 'Shopping';
    if (field) return drawField();
    const L = LISTS.find(x => x[0] === cur), items = draft[cur] || [], tk = new Set(ticked(cur)), s = saved(), B = buys(), monthWord = new Date(ymNow() + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long' });
    $('sh-tabs').innerHTML = LISTS.map(l => '<button data-l="' + l[0] + '" aria-pressed="' + (l[0] === cur) + '"><b>' + esc(l[1]) + '</b><small>' + kes(listTotal(draft, l[0])) + (l[3] ? ' a month' : '') + '</small></button>').join('');
    const T = totals(draft), old = totals(s.v.lists);
    const chg = c => Math.round(T[c]) !== Math.round(old[c]) ? ' <small style="display:inline;color:var(--red)">(was ' + kes(old[c]) + ')</small>' : '';
    const fromTxt = s.v.from ? new Date(s.v.from + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : '';
    let h = '<div class="shsum">Monthly budget from these lists:<br>Supermarket Shopping <b>' + kes(T['Supermarket Shopping']) + '</b>' + chg('Supermarket Shopping') + '<br>Soko Shopping <b>' + kes(T['Soko Shopping']) + '</b>' + chg('Soko Shopping') + ' · Medication <b>' + kes(T.Medication) + '</b>' + chg('Medication')
      + '<br>Bought so far in ' + monthWord + ': <b>' + kes(Object.keys(B).reduce((a, id) => a + boughtKes(B, id), 0)) + '</b> of <b>' + kes(T['Supermarket Shopping'] + T['Soko Shopping'] + T.Medication) + '</b> planned'
      + '<br>Henry\'s budget <b>' + kes(byPerson(draft).henry) + '</b> · Essie\'s budget <b>' + kes(byPerson(draft).essie) + '</b>'
      + '<small>Supermarket = Henry\'s list + Essie\'s personal items. Used for the budget from ' + esc(fromTxt) + ' onward.' + (s.by ? ' Last changed by ' + esc((K.PEOPLE[s.by] || {}).name || s.by) + ', ' + new Date(s.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + '.' : '') + ' Tick what you are buying today, from any list and for either of you. Buy a few at a time or in bulk: set today\'s quantity and the price you pay.</small></div>';
    const groups = cur === 'super' ? ['Essential', 'Non-essential'] : [null];
    const base = (saved().v.lists[cur] || []).reduce((m, it) => (m[it.id] = JSON.stringify(it), m), {});
    groups.forEach(g => {
      const rows = items.filter(it => !g || (it.g || 'Essential') === g);
      if (g) h += '<div class="shgrp"><span>' + g + '</span><span>' + kes(rows.reduce((a, it) => a + per(it, L[3]), 0)) + '</span></div>';
      rows.forEach(it => {
        const m = L[3] ? Math.max(1, n0(it.m) || 1) : 1, bq = boughtQ(B, it.id), pq = n0(it.q), lp = lastPaid(it.id), pk = pickOf(cur, it, B);
        const prog = bq ? '<span class="shprog"><i style="width:' + Math.min(100, pq ? bq / pq * 100 : 100) + '%"></i></span><span class="shpt">' + (bq >= pq && pq ? '✓ ' : '') + 'Bought ' + bq + ' of ' + pq + ' in ' + monthWord + (bq > pq ? ' (' + (bq - pq) + ' extra in stock)' : '') + ' · ' + kes(boughtKes(B, it.id)) + '</span>' : '';
        const lpTxt = lp !== null && lp !== n0(it.p) ? ' · last paid ' + kes(lp) : '';
        h += '<div class="shit' + (bq >= pq && pq && !pk ? ' full' : '') + (base[it.id] !== JSON.stringify(it) ? ' chg' : '') + '"><input type="checkbox" data-tk="' + it.id + '"' + (tk.has(it.id) ? ' checked' : '') + ' aria-label="Bought ' + esc(it.n) + '"><button class="nm" data-ed="' + it.id + '"><b>' + esc(it.n || 'New item') + '</b><small>' + n0(it.q) + ' × ' + kes(n0(it.p)) + (m > 1 ? ' · lasts ' + m + ' months' : '') + ' · ' + esc(pname(ownerOf(it, cur))) + '\'s budget' + lpTxt + '</small>' + prog + '</button><span class="am">' + kes(n0(it.q) * n0(it.p)) + '</span></div>';
        if (pk) h += '<div class="shtoday" data-tid="' + it.id + '"><span>Today</span><button data-dq="-1" aria-label="One less">−</button><input data-tq inputmode="decimal" value="' + pk.q + '" aria-label="Quantity today"><button data-dq="1" aria-label="One more">+</button><span>at KES</span><input data-tp inputmode="decimal" value="' + pk.p + '" aria-label="Price each today"><b>' + kes(pk.q * pk.p) + '</b>' + (pk.q > Math.max(0, pk.left) && pq ? '<small>' + (pk.left > 0 ? 'Buying in bulk: ' + (pk.q - pk.left) + ' more than the ' + pk.left + ' left this month' : 'Extra stock: this month\'s ' + pq + ' are already bought') + '. The budget stays the same.</small>' : pk.left > 0 && pk.q < pk.left ? '<small>' + (pk.left - pk.q) + ' left to buy later this month.</small>' : '') + '</div>';
        if (editing === it.id) h += '<div class="shed"><label class="w">Item<input data-f="n" value="' + esc(it.n || '') + '" placeholder="e.g. Sugar 1kg"></label><label>How many<input data-f="q" inputmode="decimal" value="' + n0(it.q) + '"></label><label>Price each (KES)<input data-f="p" inputmode="decimal" value="' + n0(it.p) + '"></label>'
          + (L[3] ? '<label>Lasts (months)<input data-f="m" inputmode="decimal" value="' + m + '"></label>' : '') + (cur === 'super' ? '<label>Group<select data-f="g"><option' + ((it.g || 'Essential') === 'Essential' ? ' selected' : '') + '>Essential</option><option' + (it.g === 'Non-essential' ? ' selected' : '') + '>Non-essential</option></select></label>' : '')
          + '<label' + (cur === 'super' || L[3] ? '' : ' class="w"') + '>Whose budget<select data-f="w"><option value="henry"' + (ownerOf(it, cur) === 'henry' ? ' selected' : '') + '>Henry</option><option value="essie"' + (ownerOf(it, cur) === 'essie' ? ' selected' : '') + '>Essie</option></select></label>'
          + '<div class="row"><button class="del" data-del="' + it.id + '">Remove item</button><button data-done="1">Done</button></div></div>';
      });
    });
    h += '<button class="shadd" id="sh-add">+ Add an item to ' + esc(L[1]) + '</button>';
    $('sh-body').innerHTML = h;
    const pk = picks(), pkSum = pk.reduce((a, x) => a + x.cost, 0);
    $('sh-bar').innerHTML = dirty()
      ? '<span><b>Unsaved changes.</b> They change the budget once saved.</span><button class="sec" id="sh-dis">Discard</button><button class="pri" id="sh-save">Save</button>'
      : pk.length ? '<span>Today: <b>' + pk.length + (pk.length === 1 ? ' item' : ' items') + '</b> · <b>' + kes(pkSum) + '</b><br><button class="linkish" id="sh-clr" style="min-height:auto;padding:0;font-size:12.5px">Clear ticks</button></span><button class="sec" id="sh-pdf">PDF</button><button class="pri" id="sh-go">Start shopping</button>'
      : '<span>Tick what you are buying today, from any list. Then download the list as a PDF or log the trip.</span>';
    bind();
  }
  function bind() {
    const body = $('sh-body'), L = LISTS.find(x => x[0] === cur);
    body.querySelectorAll('[data-tk]').forEach(c => c.onchange = () => { setPick(cur, c.dataset.tk, c.checked ? {} : null); draw(); });
    body.querySelectorAll('.shtoday').forEach(box => {
      const id = box.dataset.tid, qI = box.querySelector('[data-tq]'), pI = box.querySelector('[data-tp]');
      box.querySelectorAll('[data-dq]').forEach(b => b.onclick = () => { setPick(cur, id, { q: Math.max(0.5, n0(qI.value) + +b.dataset.dq) }); draw(); });
      qI.onchange = () => { setPick(cur, id, { q: Math.max(0, n0(qI.value)) }); draw(); };
      pI.onchange = () => { setPick(cur, id, { p: Math.max(0, n0(pI.value)) }); draw(); };
    });
    body.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { editing = editing === b.dataset.ed ? null : b.dataset.ed; draw(); const f = body.querySelector('.shed input'); if (f && !draft[cur].find(x => x.id === editing).n) f.focus(); });
    body.querySelectorAll('.shed [data-f]').forEach(inp => {
      const upd = () => { const it = draft[cur].find(x => x.id === editing); if (!it) return; const f = inp.dataset.f; it[f] = f === 'n' || f === 'g' || f === 'w' ? inp.value : n0(inp.value); refreshLight(); };
      inp.addEventListener('input', upd); inp.addEventListener('change', () => { upd(); draw(); });
    });
    body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { draft[cur] = draft[cur].filter(x => x.id !== b.dataset.del); editing = null; draw(); });
    body.querySelectorAll('[data-done]').forEach(b => b.onclick = () => { editing = null; draw(); });
    $('sh-add').onclick = () => { const it = { id: uid(), n: '', q: 1, p: 0, w: DEF_OWNER[cur] }; if (L[3]) it.m = 1; if (cur === 'super') it.g = 'Essential'; draft[cur].push(it); editing = it.id; draw(); const f = $('sh-body').querySelector('.shed input'); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); } };
    if ($('sh-dis')) $('sh-dis').onclick = () => { draft = clone(saved().v.lists); editing = null; draw(); };
    if ($('sh-save')) $('sh-save').onclick = confirmSave;
    if ($('sh-clr')) $('sh-clr').onclick = () => { clearPicks(); draw(); };
    if ($('sh-pdf')) $('sh-pdf').onclick = pdfDialog;
    if ($('sh-go')) $('sh-go').onclick = () => { field = true; draw(); $('sh-body').scrollTop = 0; };
  }
  /* ---------- today's picks (ticked items across all lists) ---------- */
  function picks(onlyCart) {
    const src = draft || saved().v.lists, out = [];
    const B = buys();
    LISTS.forEach(([k, name, cat]) => (src[k] || []).forEach(it => {
      const pk = pickOf(k, it, B); if (!pk || pk.q <= 0) return;
      if (onlyCart) { if (pk.cart && pk.got > 0) out.push({ k, list: name, cat, it, w: ownerOf(it, k), q: pk.got, p: pk.p, left: pk.left, cost: pk.got * pk.p }); }
      else out.push({ k, list: name, cat, it, w: ownerOf(it, k), q: pk.q, p: pk.p, left: pk.left, cart: pk.cart, got: pk.got, cost: pk.q * pk.p });
    }));
    return out;
  }
  /* ---------- in the shop: tap items into the cart, balances go down as you buy ---------- */
  function drawField() {
    const pk = picks(), ym = ymNow(), cart = pk.filter(x => x.cart), inCart = cart.reduce((a, x) => a + x.got * x.p, 0), planned = pk.reduce((a, x) => a + x.cost, 0);
    let carry = LS.get('kibubu-shopcarry', null); if (carry === null || carry === '') carry = Math.ceil(planned);
    const left = n0(carry) - inCart, plan = K.planOf(ym, 'Expenses'), used = K.agg(ym, 'Expenses');
    const cats = [...new Set(pk.map(x => x.cat))];
    $('sh-tabs').innerHTML = '';
    let h = '<div class="fsum"><div class="ftop"><label>Cash I\'m carrying<span>KES <input id="fd-carry" inputmode="decimal" value="' + Math.round(n0(carry)) + '"></span></label><div class="fleft' + (left < 0 ? ' neg' : '') + '"><small>' + (left < 0 ? 'Over by' : 'Left') + '</small><b>' + kes(Math.abs(left)) + '</b></div></div>'
      + '<div class="fbar"><i style="width:' + Math.min(100, n0(carry) ? inCart / n0(carry) * 100 : 0) + '%"></i></div>'
      + '<p class="fline">In cart <b>' + kes(inCart) + '</b> · ' + cart.length + ' of ' + pk.length + ' items · planned today ' + kes(planned) + '</p>'
      + cats.map(c => { const l0 = n0(plan[c]) - n0(used[c]), cc = cart.filter(x => x.cat === c).reduce((a, x) => a + x.got * x.p, 0); return '<p class="fline">' + esc(c) + ' budget left this month: <b>' + kes(l0 - cc) + '</b>' + (cc ? ' <s>' + kes(l0) + '</s>' : '') + '</p>'; }).join('')
      + '</div>';
    LISTS.forEach(([k, name]) => {
      const rows = pk.filter(x => x.k === k); if (!rows.length) return;
      h += '<div class="shgrp"><span>' + esc(name) + '</span><span>' + kes(rows.filter(x => x.cart).reduce((a, x) => a + x.got * x.p, 0)) + ' in cart</span></div>';
      rows.forEach(x => {
        h += '<div class="fld' + (x.cart ? ' on' : '') + '" data-k="' + k + '" data-id="' + x.it.id + '"><button class="fcart" aria-pressed="' + x.cart + '" aria-label="' + (x.cart ? 'Take out of cart: ' : 'Put in cart: ') + esc(x.it.n) + '">' + (x.cart ? '✓' : '') + '</button>'
          + '<div class="fn"><b>' + esc(x.it.n) + '</b><small>Need ' + x.q + ' at ' + kes(x.p) + (x.w !== S().who ? ' · for ' + esc(pname(x.w)) : '') + '</small>'
          + (x.cart ? '<div class="fgot"><span>Got</span><button data-g="-1" aria-label="One less">−</button><input data-got inputmode="decimal" value="' + x.got + '" aria-label="How many you got"><button data-g="1" aria-label="One more">+</button><span>at</span><input data-fp inputmode="decimal" value="' + x.p + '" aria-label="Price each"></div>' : '') + '</div>'
          + '<b class="fam">' + (x.cart ? kes(x.got * x.p) : kes(x.cost)) + '</b></div>';
      });
    });
    h += '<p class="fhint">Tap the circle as each item goes into your basket. Change Got if you bought fewer or more, and the price if it changed. Items you do not get stay ticked for next time.</p>';
    $('sh-body').innerHTML = h;
    $('sh-bar').innerHTML = '<button class="sec" id="fd-back">Lists</button>' + (cart.length < pk.length ? '<button class="sec" id="fd-all">All in cart</button>' : '') + '<button class="pri" id="fd-fin"' + (cart.length ? '' : ' disabled') + '>Finish · ' + kes(inCart) + '</button>';
    const body = $('sh-body');
    body.querySelectorAll('.fld').forEach(r => {
      const k = r.dataset.k, id = r.dataset.id;
      r.querySelector('.fcart').onclick = () => { const v = (pickMap()[k] || {})[id] || {}; setPick(k, id, { cart: !v.cart }); try { if (!v.cart && navigator.vibrate) navigator.vibrate(15); } catch (e) {} draw(); };
      r.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const x = pk.find(y => y.it.id === id); setPick(k, id, { got: Math.max(0, x.got + +b.dataset.g) }); draw(); });
      const g = r.querySelector('[data-got]'), fp = r.querySelector('[data-fp]');
      if (g) g.onchange = () => { setPick(k, id, { got: Math.max(0, n0(g.value)) }); draw(); };
      if (fp) fp.onchange = () => { setPick(k, id, { p: Math.max(0, n0(fp.value)) }); draw(); };
    });
    $('fd-carry').onchange = e => { LS.set('kibubu-shopcarry', n0(e.target.value)); draw(); };
    $('fd-back').onclick = () => { field = false; draw(); };
    if ($('fd-all')) $('fd-all').onclick = () => { pk.forEach(x => setPick(x.k, x.it.id, { cart: true })); draw(); };
    $('fd-fin').onclick = () => logDialog(true);
  }
  function groupsOf(pk) {
    const g = {}; pk.forEach(x => { const key = x.cat + '|' + x.w; (g[key] = g[key] || { cat: x.cat, w: x.w, items: [], amt: 0 }).items.push(x); g[key].amt += x.cost; });
    return Object.values(g);
  }
  function logDialog(onlyCart) {
    const pk = picks(onlyCart), G = groupsOf(pk), me = S().who, acc = K.ACCTS(), def = acc.find(a => a === 'M-Pesa ' + pname(me)) || acc.find(a => /m-?pesa/i.test(a)) || '';
    if (!G.length) return;
    K.dialog('<h3>Log today\'s shopping</h3><p>' + (G.length === 1 ? 'One entry' : G.length + ' entries, one per budget line and person') + ', logged by you:</p><div class="fx-mql">' + G.map(g => '<div class="fx-al"><div class="x"><b>' + esc(g.cat) + ' · ' + kes(g.amt) + '</b><small>' + (g.w === me ? 'Your budget' : 'For ' + esc(pname(g.w)) + '\'s budget') + ' · ' + g.items.length + (g.items.length === 1 ? ' item' : ' items') + '</small></div></div>').join('') + '</div>'
      + '<label style="font-weight:600;font-size:14px">Paid from<select id="lg-a" class="dlg-in" style="font-size:16px"><option value="">No account</option>' + acc.map(a => '<option' + (a === def ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></label>'
      + '<label style="font-weight:600;font-size:14px">Date<input id="lg-d" type="date" class="dlg-in" value="' + K.todayStr() + '"></label>'
      + '<p style="font-size:13px;color:var(--mute)">Uses the quantities and prices you entered. You can still change an entry later in History.</p><div class="btns"><button class="btn red" id="lg-y">Log ' + (G.length === 1 ? 'it' : 'all ' + G.length) + '</button><button class="btn ghost" id="lg-n">Cancel</button></div>', c => {
      $('lg-n').onclick = c;
      $('lg-y').onclick = async () => {
        const acct = $('lg-a').value, d = $('lg-d').value || K.todayStr();
        for (const g of G) {
          const names = g.items.map(x => x.q + ' ' + x.it.n), note = (g.w === me ? 'Shopping: ' : 'Shopping for ' + pname(g.w) + ': ') + names.slice(0, 4).join(', ') + (names.length > 4 ? ' +' + (names.length - 4) + ' more' : '');
          await K.addEntry({ type: 'Expenses', cat: g.cat, amt: String(Math.round(g.amt)), d, acct, note });
        }
        await recordBuys(pk, d);
        c(); if (onlyCart) pk.forEach(x => setPick(x.k, x.it.id, null)); else clearPicks();
        if (onlyCart) { LS.set('kibubu-shopcarry', null); field = false; }
        try { K.sfx && K.sfx(K.sfxFor ? K.sfxFor('Expenses') : 'expense'); } catch (e) {}
        K.toast('Logged ' + G.length + (G.length === 1 ? ' entry' : ' entries') + ' · ' + kes(G.reduce((a, g) => a + g.amt, 0))); draw();
      };
    });
  }
  /* ---------- PDF of today's picks (written by hand, no library needed) ---------- */
  function makePdf(pk) {
    const W = 595, H = 842, M = 40;
    const lat = s => String(s).replace(/[‘’]/g, "'").replace(/[“”]/g, '"').replace(/[–—]/g, '-').replace(/→/g, '->').replace(/…/g, '...').replace(/[^\x20-\x7e\xa0-\xff]/g, '?');
    const pe = s => lat(s).replace(/\\/g, '\\\\').replace(/\(/g, '\\(').replace(/\)/g, '\\)');
    const wid = (s, z) => lat(s).length * z * 0.52;
    const fit = (s, z, w) => { s = lat(s); while (s.length > 3 && wid(s, z) > w) s = s.slice(0, -2); return s === lat(s) ? s : s + '...'; };
    const pages = []; let ops = [], y = H - M;
    const T = (x, yy, z, s, bold, gray, right) => { const t = fit(s, z, 515); const xx = right ? x - wid(t, z) : x; ops.push('BT /' + (bold ? 'F2' : 'F1') + ' ' + z + ' Tf ' + (gray ? '0.42 0.42 0.42 rg ' : '0 0 0 rg ') + xx.toFixed(1) + ' ' + yy.toFixed(1) + ' Td (' + pe(t) + ') Tj ET'); };
    const newPage = () => { if (ops.length) pages.push(ops.join('\n')); ops = []; y = H - M; };
    const need = h => { if (y - h < M + 30) { newPage(); } };
    const col = { box: M, item: M + 20, qty: 360, price: 430, total: 500, who: W - M };
    const today = new Date().toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
    const total = pk.reduce((a, x) => a + x.cost, 0);
    T(M, y - 6, 22, 'Shopping list', true); y -= 30;
    T(M, y, 10.5, today + '  |  prepared by ' + pname(S().who) + ' in Kibubu  |  ' + pk.length + ' items  |  ' + kes(total), false, true); y -= 26;
    LISTS.forEach(([k, name]) => {
      const rows = pk.filter(x => x.k === k); if (!rows.length) return;
      need(60);
      T(M, y, 13, name, true); T(W - M, y, 11, kes(rows.reduce((a, x) => a + x.cost, 0)), true, false, true); y -= 10;
      ops.push('0.93 0.93 0.93 rg ' + M + ' ' + (y - 16) + ' ' + (W - 2 * M) + ' 16 re f');
      [['Item', col.item], ['Qty', col.qty, 1], ['Price', col.price, 1], ['Total', col.total, 1], ['For', col.who, 1]].forEach(h => T(h[1], y - 11.5, 8.5, h[0], true, true, h[2]));
      y -= 30;
      rows.forEach(x => {
        need(20);
        ops.push('0.3 0.3 0.3 RG 0.8 w ' + col.box + ' ' + (y - 2) + ' 10 10 re S');
        T(col.item, y, 10.5, fit(x.it.n + (x.q > Math.max(0, x.left) && n0(x.it.q) ? '  (bulk)' : x.left > x.q ? '  (' + x.left + ' left this month)' : ''), 10.5, col.qty - col.item - 30));
        T(col.qty, y, 10.5, String(x.q), false, false, true);
        T(col.price, y, 10.5, Math.round(x.p).toLocaleString('en-KE'), false, false, true);
        T(col.total, y, 10.5, Math.round(x.cost).toLocaleString('en-KE'), true, false, true);
        T(col.who, y, 9.5, pname(x.w), false, true, true);
        ops.push('0.88 0.88 0.88 RG 0.5 w ' + M + ' ' + (y - 6) + ' m ' + (W - M) + ' ' + (y - 6) + ' l S');
        y -= 20;
      });
      y -= 12;
    });
    need(70);
    ops.push('0 0 0 RG 1 w ' + M + ' ' + (y + 6) + ' m ' + (W - M) + ' ' + (y + 6) + ' l S'); y -= 12;
    const bp = { henry: 0, essie: 0 }; pk.forEach(x => bp[x.w] += x.cost);
    T(M, y, 11, 'For Henry\'s budget: ' + kes(bp.henry) + '     For Essie\'s budget: ' + kes(bp.essie), false, true); y -= 22;
    T(M, y, 15, 'Total to carry: ' + kes(total), true); y -= 30;
    T(M, y, 8.5, 'Quantities and prices are for today. Tick each box as you buy.', false, true);
    newPage();
    // assemble
    const objs = ['<< /Type /Catalog /Pages 2 0 R >>', null, '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>'];
    const kids = [];
    pages.forEach((c, i) => {
      const foot = 'BT /F1 8 Tf 0.5 0.5 0.5 rg ' + M + ' 24 Td (' + pe('Kibubu  |  page ' + (i + 1) + ' of ' + pages.length) + ') Tj ET';
      const content = c + '\n' + foot;
      objs.push('<< /Length ' + content.length + ' >>\nstream\n' + content + '\nendstream');
      objs.push('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + W + ' ' + H + '] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ' + (objs.length) + ' 0 R >>');
      kids.push(objs.length + ' 0 R');
    });
    objs[1] = '<< /Type /Pages /Kids [' + kids.join(' ') + '] /Count ' + kids.length + ' >>';
    let out = '%PDF-1.4\n%\xe2\xe3\xcf\xd3\n'; const offs = [];
    objs.forEach((o, i) => { offs.push(out.length); out += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    const xref = out.length;
    out += 'xref\n0 ' + (objs.length + 1) + '\n0000000000 65535 f \n' + offs.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size ' + (objs.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF';
    const bytes = new Uint8Array(out.length); for (let i = 0; i < out.length; i++) bytes[i] = out.charCodeAt(i) & 255;
    return new Blob([bytes], { type: 'application/pdf' });
  }
  async function pdfDialog() {
    const pk = picks(); if (!pk.length) return;
    const blob = makePdf(pk), name = 'Kibubu shopping ' + K.todayStr() + '.pdf';
    const file = (() => { try { return new File([blob], name, { type: 'application/pdf' }); } catch (e) { return null; } })();
    const canShare = file && navigator.canShare && navigator.canShare({ files: [file] });
    K.dialog('<h3>Today\'s shopping list</h3><p>' + pk.length + (pk.length === 1 ? ' item' : ' items') + ' · ' + kes(pk.reduce((a, x) => a + x.cost, 0)) + ', grouped by list, with a box to tick for each item.</p><div class="btns"><button class="btn red" id="pd-d">Download PDF</button>' + (canShare ? '<button class="btn ghost" id="pd-s">Share (WhatsApp…)</button>' : '') + '<button class="btn ghost" id="pd-x">Close</button></div>', c => {
      $('pd-x').onclick = c;
      $('pd-d').onclick = async () => { try { await window.KibubuGo.Downloads.save({ filename: name, data: blob }); K.toast('Saved ' + name); } catch (e) { K.toast('Could not save the PDF'); } c(); };
      if ($('pd-s')) $('pd-s').onclick = async () => { try { await navigator.share({ files: [file], title: 'Shopping list' }); } catch (e) {} c(); };
    });
  }
  function refreshLight() {   // update totals while typing, without redrawing the editor
    const L = LISTS.find(x => x[0] === cur);
    $('sh-tabs').querySelectorAll('[data-l]').forEach(b => { const l = LISTS.find(x => x[0] === b.dataset.l); b.querySelector('small').textContent = kes(listTotal(draft, l[0])) + (l[3] ? ' a month' : ''); });
    const it = draft[cur].find(x => x.id === editing), row = it && $('sh-body').querySelector('[data-ed="' + it.id + '"]');
    if (row) { row.querySelector('b').textContent = it.n || 'New item'; row.parentNode.querySelector('.am').textContent = kes(n0(it.q) * n0(it.p)); const m = L[3] ? Math.max(1, n0(it.m) || 1) : 1; row.querySelector('small').textContent = n0(it.q) + ' × ' + kes(n0(it.p)) + (m > 1 ? ' · lasts ' + m + ' months' : ''); }
    if (!$('sh-save')) draw();
  }
  function changes() {
    const out = [], old = saved().v.lists;
    LISTS.forEach(([k, name]) => {
      const a = old[k] || [], b = draft[k] || [], A = new Map(a.map(x => [x.id, x]));
      b.forEach(it => { const o = A.get(it.id); if (!o) { out.push('Added ' + (it.n || 'an item') + ' to ' + name); return; } const d = []; if (o.n !== it.n) d.push('renamed to ' + it.n); if (n0(o.q) !== n0(it.q)) d.push('qty ' + n0(o.q) + '→' + n0(it.q)); if (n0(o.p) !== n0(it.p)) d.push('price ' + n0(o.p) + '→' + n0(it.p)); if (n0(o.m || 1) !== n0(it.m || 1)) d.push('lasts ' + n0(o.m || 1) + '→' + n0(it.m || 1) + ' months'); if ((o.g || '') !== (it.g || '')) d.push('moved to ' + it.g); if (ownerOf(o, k) !== ownerOf(it, k)) d.push('now on ' + pname(ownerOf(it, k)) + '\'s budget'); if (d.length) out.push(name + ': ' + (o.n || 'item') + ' ' + d.join(', ')); });
      const B = new Set(b.map(x => x.id)); a.forEach(o => { if (!B.has(o.id)) out.push('Removed ' + o.n + ' from ' + name); });
    });
    return out;
  }
  function confirmSave() {
    const ch = changes(); if (!ch.length) { draw(); return; }
    const bad = LISTS.some(([k]) => (draft[k] || []).some(it => !String(it.n || '').trim())); if (bad) return K.toast('Give every item a name first');
    const ym = K.todayStr().slice(0, 7), T = totals(draft), cp = K.planOf(ym, 'Expenses'), O = {}; Object.keys(T).forEach(c => O[c] = n0(cp[c]));
    const other = (K.PEOPLE[S().who === 'henry' ? 'essie' : 'henry'] || {}).name;
    const imp = Object.keys(T).filter(c => Math.round(T[c]) !== Math.round(O[c])).map(c => c + ': ' + kes(O[c]) + ' → <b>' + kes(T[c]) + '</b>');
    K.dialog('<h3>Are you sure?</h3><p>Save ' + ch.length + (ch.length === 1 ? ' change' : ' changes') + ' to the shopping lists?' + (imp.length ? ' The monthly budget changes from ' + new Date(ym + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + ':' : '') + '</p>' + (imp.length ? '<p style="margin:0 0 6px">' + imp.join('<br>') + '</p>' : '') + '<ul class="shchg">' + ch.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul><p style="font-size:13px;color:var(--mute)">' + esc(other) + ' gets a notification.</p><div class="btns"><button class="btn red" id="sc-y">Yes, save</button><button class="btn ghost" id="sc-n">Keep editing</button></div>', c => {
      $('sc-n').onclick = c;
      $('sc-y').onclick = async () => {
        c(); const s = saved().v, from = !s.from || ym < s.from ? ym : s.from;
        const note = (imp.length ? imp.map(x => x.replace(/<\/?b>/g, '')).join('; ') + '. ' : '') + ch.slice(0, 3).join('; ') + (ch.length > 3 ? '; and ' + (ch.length - 3) + ' more' : '');
        await K.setSetting('shop', { lists: draft, from, note, by: S().who, changes: ch.length });
        draft = clone(draft); editing = null; K.toast('Shopping lists saved. ' + other + ' will be notified.'); draw(); K.render();
      };
    });
  }

  /* tell this phone when the other person changed the lists */
  let seenAt = LS.get('kibubu-shopseen', 0);
  function watch() {
    const x = (S().set || {}).shop; if (!x || !S().who) return;
    if (x.at > seenAt) { if (seenAt && x.by && x.by !== S().who) K.toast(((K.PEOPLE[x.by] || {}).name || 'Someone') + ' updated the shopping lists'); seenAt = x.at; LS.set('kibubu-shopseen', seenAt); if (!P.hidden && !dirty()) { draft = clone(saved().v.lists); draw(); } }
  }

  window.KS = { openField: () => open(null, true), _pdf: () => makePdf(picks()), open, planFor, covers, sync: () => { sync(); watch(); }, isOpen: () => !P.hidden, close, edgeOpen: () => !panel.hidden, closeEdge, _test: { totals, changes: () => changes() } };
  sync(); setTimeout(() => K.render(), 0);
})();
