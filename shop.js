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
  #edgetab.dock-l{border-radius:0 12px 12px 0;box-shadow:2px 4px 16px rgba(0,0,0,.25)}
  #edgetab.dot.dock-l::after{left:auto;right:-12px}
  #edgetab.dot.lit.dock-l{box-shadow:4px 0 22px 4px rgba(255,42,47,.85)}
  #edgetab.docking{width:28px}
  #edgepanel.dock-l{transform-origin:left center}
  #edgescrim{position:fixed;inset:0;z-index:57;background:rgba(0,0,0,.25)}
  #edgescrim[hidden]{display:none}
  #edgepanel{position:fixed;right:10px;bottom:calc(96px + env(safe-area-inset-bottom));z-index:58;width:108px;padding:12px 8px;border-radius:24px;background:color-mix(in srgb,var(--card) 92%,transparent);-webkit-backdrop-filter:blur(18px);backdrop-filter:blur(18px);box-shadow:0 16px 40px rgba(0,0,0,.35),inset 0 0 0 1px var(--line);display:grid;gap:10px;transform-origin:right bottom;animation:edgein .22s cubic-bezier(.2,.8,.2,1)}
  #edgepanel[hidden]{display:none}
  #edgetab.dot{width:24px;background:#5a0a0c;transition:none}
  #edgetab.dot.lit{background:#ff2a2f;box-shadow:-4px 0 22px 4px rgba(255,42,47,.85)}
  #edgetab.dot::before{background:#fff;opacity:1}
  #edgetab.dot::after{content:attr(data-n);position:absolute;top:-10px;left:-12px;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:#e0262b;color:#fff;font:800 11px/20px var(--fb);text-align:center;box-shadow:0 0 0 2px var(--bg)}
  @keyframes edgeblink{0%,100%{background:#e0262b;box-shadow:-2px 0 0 0 rgba(224,38,43,.0),-4px 0 18px 2px rgba(224,38,43,.75)}50%{background:#7a0d10;box-shadow:-2px 0 0 0 rgba(224,38,43,0),-2px 0 6px 0 rgba(224,38,43,.25)}}
  #edgepanel [data-e="mpesa"].alert .eic{box-shadow:inset 0 0 0 2px #e0262b}
  #edgepanel.lit [data-e="mpesa"].alert .eic{background:#ff2a2f}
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
  .shmode{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:2px 0 12px}
  .shmode button{display:grid;text-align:left;padding:10px 14px;border-radius:16px;background:var(--card);color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
  .shmode button b{font-size:15px}.shmode button small{font-size:12px;color:var(--mute)}
  .shmode button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}.shmode button[aria-pressed=true] small{color:var(--bg);opacity:.75}
  .planbanner{border-radius:18px;padding:14px;margin-bottom:12px;background:repeating-linear-gradient(135deg,color-mix(in srgb,var(--red) 10%,var(--card)) 0 14px,color-mix(in srgb,var(--red) 5%,var(--card)) 14px 28px);box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--red) 45%,transparent);font-size:13.5px;line-height:1.45}
  .planbanner > b{display:inline-block;font-size:11px;letter-spacing:.14em;background:var(--red);color:var(--on-acc,#111);padding:3px 8px;border-radius:6px;margin-bottom:6px}
  .planbanner > span{display:block;color:var(--ink)}.planbanner small{display:block;color:var(--mute);margin-top:6px;font-size:12px}
  .planfig{display:flex;flex-wrap:wrap;gap:4px 14px;margin-top:6px;color:var(--mute);font-size:13px}.planfig b{color:var(--ink)}
  #shopp.plan .shtabs button[aria-pressed=true]{background:var(--red);color:var(--on-acc,#111)}
  #shopp.plan .shtabs button[aria-pressed=true] small{color:inherit;opacity:.8}
  .pli{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:12px 12px 12px 6px;margin:6px 0;border-radius:14px;background:var(--card);color:var(--ink);border-left:4px solid var(--red);box-shadow:inset 0 0 0 1px var(--line)}
  .pli.on{box-shadow:inset 0 0 0 2px var(--red)}
  .pli .bdg{flex:none;font-size:9px;font-weight:800;letter-spacing:.12em;text-transform:uppercase;color:var(--red);writing-mode:vertical-rl;transform:rotate(180deg)}
  .pli .x{flex:1;min-width:0}.pli .x b{display:block;font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.pli .x small{color:var(--mute);font-size:12.5px}
  .pli .am{font-weight:700;font-variant-numeric:tabular-nums;white-space:nowrap}
  .wtag{display:inline;width:auto;font-style:normal;font-weight:700;padding:1px 7px;border-radius:6px;color:var(--ink)}.wtag.henry{background:color-mix(in srgb,#3b82f6 20%,transparent)}.wtag.essie{background:color-mix(in srgb,#e85d9a 22%,transparent)}
  .shed.new{box-shadow:inset 0 0 0 2px var(--red)}
  .edh{grid-column:1/-1;margin:0;font-weight:700}
  .whosel{grid-column:1/-1;display:grid;gap:6px;font-size:13px;font-weight:600}
  .seg2{display:grid;grid-template-columns:1fr 1fr;gap:6px}.seg2 button{min-height:44px;border-radius:12px;font-weight:700;color:var(--ink);box-shadow:inset 0 0 0 1px var(--line)}
  .seg2 button[aria-pressed=true]{background:var(--ink);color:var(--bg);box-shadow:none}
  .shed .row .pri2{background:var(--red);color:var(--on-acc,#111);box-shadow:none}
  .shit .nm{cursor:pointer}
  .fgrp{align-items:center}.fpay{min-height:34px;padding:0 12px;border-radius:999px;background:var(--red);color:var(--on-acc,#111);font:700 12.5px/1 var(--fb);letter-spacing:0;text-transform:none}
  .shsearch{position:relative;margin:6px 16px 2px;display:flex;align-items:center;gap:8px;height:46px;padding:0 6px 0 14px;border-radius:14px;background:var(--card);box-shadow:inset 0 0 0 1px var(--line);flex:none}
  .shsearch:focus-within{box-shadow:inset 0 0 0 2px var(--ink)}
  .shsearch svg{width:18px;height:18px;flex:none;fill:none;stroke:var(--mute);stroke-width:2;stroke-linecap:round}
  .shsearch input{flex:1;min-width:0;border:0;background:none;color:var(--ink);font:500 16px/1 var(--fb);outline:none;height:100%}
  .shsearch input::placeholder{color:var(--mute)}
  #sh-qx{width:34px;height:34px;border-radius:50%;color:var(--mute);font-size:14px;visibility:hidden}
  .shsearch:has(input:not(:placeholder-shown)) #sh-qx{visibility:visible}
  .shsug{position:absolute;left:0;right:0;top:calc(100% + 6px);z-index:5;max-height:min(60vh,430px);overflow-y:auto;border-radius:16px;background:var(--card);box-shadow:0 18px 40px rgba(0,0,0,.22),inset 0 0 0 1px var(--line);padding:6px}
  .shsug .sg{display:flex;align-items:center;gap:10px;width:100%;text-align:left;padding:10px;border-radius:12px;color:var(--ink);min-height:52px}
  .shsug .sg.sel,.shsug .sg:hover{background:color-mix(in srgb,var(--ink) 7%,transparent)}
  .shsug .sg .x{flex:1;min-width:0}.shsug .sg b{display:block;font-size:15px;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  .shsug .sg small{color:var(--mute);font-size:12.5px}
  .shsug mark{background:color-mix(in srgb,var(--red) 28%,transparent);color:inherit;border-radius:3px;padding:0 1px}
  .shsug .st{flex:none;font-size:12px;font-weight:700;padding:6px 10px;border-radius:999px;box-shadow:inset 0 0 0 1px var(--line)}
  .shsug .st.on{background:var(--ink);color:var(--bg);box-shadow:none}
  .shsug .sg.add b{color:var(--red)}
  #shopp.field .shsearch{display:none}
  .shit.hit,.pli.hit{animation:shhit 1.6s ease}
  @keyframes shhit{0%,40%{background:color-mix(in srgb,var(--red) 22%,transparent)}100%{background:transparent}}
  .seg4{grid-template-columns:1fr 1fr}.seg4 button{min-height:40px;font-size:13.5px}
  .shchg{max-height:40vh;overflow:auto;margin:8px 0 12px;padding-left:18px;font-size:14px;line-height:1.5}
  `;
  document.head.appendChild(css);

  /* ------------------------------------------------------------------ edge drawer */
  const SVG = {
    shop: '<svg viewBox="0 0 24 24"><path d="M3 4h2.2l2.1 10.2a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L20.5 8H6.2"/><circle cx="10" cy="19.5" r="1.5"/><circle cx="17" cy="19.5" r="1.5"/></svg>',
    mpesa: '<svg viewBox="0 0 24 24"><rect x="6" y="2.5" width="12" height="19" rx="2.5"/><path d="M10 5.5h4M9 11.5l2 2 4-4M10 18.5h4"/></svg>',
    money: '<svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 9.5h17M8 3v4M16 3v4M8 14h3M8 17h6"/></svg>',
    pay: '<svg viewBox="0 0 24 24"><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19M6.5 14.5h4"/></svg>',
    calc: '<svg viewBox="0 0 24 24"><rect x="5" y="2.5" width="14" height="19" rx="2.5"/><path d="M8.5 6.5h7M8.5 11h.01M12 11h.01M15.5 11h.01M8.5 14.5h.01M12 14.5h.01M15.5 14.5v3.5M8.5 18h.01M12 18h.01"/></svg>'
  };
  const tabBtn = document.createElement('button'); tabBtn.id = 'edgetab'; tabBtn.hidden = true; tabBtn.setAttribute('aria-label', 'Open shortcuts: shopping lists and calculator');
  const scrim = document.createElement('div'); scrim.id = 'edgescrim'; scrim.hidden = true;
  const panel = document.createElement('div'); panel.id = 'edgepanel'; panel.hidden = true; panel.setAttribute('role', 'menu');
  document.body.append(tabBtn, scrim, panel);
  const serious = () => document.documentElement.hasAttribute('data-ui');
  function drawPanel() {
    const n = ticked().length, m = mqN();
    panel.innerHTML = '<button role="menuitem" data-e="shop"><span class="eic">' + (serious() ? SVG.shop : '🛒') + '</span>Shopping' + (n ? '<i class="ebadge">' + n + '</i>' : '') + '</button><button role="menuitem" data-e="calc"><span class="eic">' + (serious() ? SVG.calc : '🧮') + '</span>Calculator</button>' + (!K.mpOn || K.mpOn() ? '<button role="menuitem" data-e="pay"><span class="eic">' + (serious() ? SVG.pay : '💳') + '</span>Pay</button>' : '') + '<button role="menuitem" data-e="money"><span class="eic">' + (serious() ? SVG.money : '📅') + '</span>Money plan</button><button role="menuitem" data-e="mpesa"' + (m ? ' class="alert"' : '') + '><span class="eic">' + (serious() ? SVG.mpesa : '📩') + '</span>M-Pesa' + (m ? '<i class="ebadge">' + m + '</i>' : '') + '</button>';
  }
  const mqN = () => { try { return window.KF && KF.mqCount ? KF.mqCount() : 0; } catch (e) { return 0; } };
  /* 29.1: blink like a car indicator (about 90 flashes a minute) and buzz 2.5 s for new M-Pesa messages */
  let blinkT = null, buzzOwed = false, testUntil = 0;
  const BUZZED = 'kibubu-mq-buzzed';
  function setBlink(on) {
    if (on && !blinkT) { let lit = false; blinkT = setInterval(() => { lit = !lit; tabBtn.classList.toggle('lit', lit); panel.classList.toggle('lit', lit); }, 333); }
    if (!on && blinkT) { clearInterval(blinkT); blinkT = null; tabBtn.classList.remove('lit'); panel.classList.remove('lit'); }
  }
  function buzz() {
    let ok = false; try { ok = !!(navigator.vibrate && navigator.vibrate(2500)); } catch (e) {}
    buzzOwed = !ok; return ok;
  }
  addEventListener('pointerdown', () => { if (buzzOwed) buzz(); }, true);
  function edgeBadge() { try { window.KF && KF.mqNotif && KF.mqNotif(); } catch (e) {} const m = Date.now() < testUntil ? Math.max(1, mqN()) : mqN(); tabBtn.classList.toggle('dot', m > 0); tabBtn.dataset.n = m > 9 ? '9+' : String(m); setBlink(m > 0 && !tabBtn.hidden);
    const ids = window.KF && KF.mqIds ? KF.mqIds() : [], seen = new Set(LS.get(BUZZED, []));
    if (ids.some(id => !seen.has(id))) { buzz(); LS.set(BUZZED, ids.concat([...seen]).slice(0, 200)); } tabBtn.setAttribute('aria-label', 'Open shortcuts: shopping, calculator and M-Pesa' + (m ? ' (' + m + ' M-Pesa waiting)' : '')); if (!panel.hidden) drawPanel(); }
  function placeEdge() {   // 35.0: open the panel beside the tab, on whichever side and height it sits
    const r = tabBtn.getBoundingClientRect(), L = tabBtn.classList.contains('dock-l'), ph = panel.offsetHeight;
    panel.classList.toggle('dock-l', L); panel.style.bottom = 'auto';
    panel.style.top = Math.max(10, Math.min(innerHeight - ph - 10, r.top + r.height / 2 - ph / 2)) + 'px';
    panel.style.left = L ? '10px' : 'auto'; panel.style.right = L ? 'auto' : '10px';
  }
  const openEdge = () => { drawPanel(); panel.hidden = false; scrim.hidden = false; placeEdge(); };
  const closeEdge = () => { panel.hidden = true; scrim.hidden = true; };
  tabBtn.onclick = openEdge; scrim.onclick = closeEdge;
  let sx = null; tabBtn.addEventListener('pointerdown', e => { sx = e.clientX; });
  addEventListener('pointerup', e => { if (sx !== null && !tabBtn.dataset.dragged && (tabBtn.classList.contains('dock-l') ? e.clientX - sx : sx - e.clientX) > 20) openEdge(); sx = null; });
  if (window.KDock) KDock.attach(tabBtn, 'edge', { h: 84, onStart: closeEdge });
  panel.addEventListener('click', e => { const b = e.target.closest('[data-e]'); if (!b) return; closeEdge(); if (b.dataset.e === 'calc') window.KC && KC.open(); else if (b.dataset.e === 'money') window.KM && KM.open('bills'); else if (b.dataset.e === 'mpesa') window.KF && KF.smsReview(); else if (b.dataset.e === 'pay') window.KF && KF.payNow(); else open(); });
  function sync() { tabBtn.hidden = !S().who || !$('lock').hidden; if (tabBtn.hidden) { closeEdge(); setBlink(false); } else edgeBadge(); }
  setInterval(() => { if (!document.hidden && S().who) sync(); }, 4000);

  /* ------------------------------------------------------------------ shopping panel */
  const P = document.createElement('div'); P.id = 'shopp'; P.hidden = true; P.setAttribute('role', 'dialog'); P.setAttribute('aria-label', 'Shopping lists');
  P.innerHTML = '<header><b>Shopping</b><button id="sh-x" aria-label="Close">✕</button></header><div class="shsearch" role="search"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><input id="sh-q" type="text" enterkeyhint="search" autocomplete="off" autocorrect="off" spellcheck="false" placeholder="Search items in all lists" aria-label="Search shopping items" aria-controls="sh-sug"><button id="sh-qx" aria-label="Clear search">✕</button><div class="shsug" id="sh-sug" role="listbox" hidden></div></div><div class="shtabs" id="sh-tabs"></div><div class="shbody" id="sh-body"></div><div class="shbar" id="sh-bar"></div>';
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
    pk.forEach(x => (mine[x.it.id] = mine[x.it.id] || []).push(Object.assign({ q: x.q, p: x.p, d, t: Date.now() }, x.x ? { x: x.x } : {})));
    await K.setSetting(key, mine);
  }
  /* 35.1: a purchase follows its tracker entry. Purchases remember their entry id (x); when that entry is deleted the purchase
     comes off the shopping list too. Purchases from before 35.1 are matched to entries by date and "Item × q @ p" in the note.
     Each phone tidies only its own record (shopbuys:<month>:<me>), and only after a fresh sync. */
  const rp = p => Math.round(n0(p) * 100) / 100, reEsc = x => String(x).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  function sweepBuys() {
    try {
      const me = S().who, set = S().set; if (!me || !set) return 0;
      const st = window.KibubuGo && KibubuGo.Cloud && KibubuGo.Cloud.state ? KibubuGo.Cloud.state() : null;
      if (!st || !st.last || Date.now() - st.last > 15 * 60000 || st.pending) return 0;
      const all = K.allTx(), ids = new Set(all.map(t => t.id)), live = all.filter(t => t.type === 'Expenses' && !/L$/.test(t.id));
      const names = {}; LISTS.forEach(([k]) => ((saved().v.lists || {})[k] || []).forEach(it => { names[it.id] = it.n; }));
      let removed = 0;
      Object.keys(set).filter(k => k.startsWith('shopbuys:') && k.endsWith(':' + me)).forEach(key => {
        const v = (set[key] || {}).v || {}, out = {}; let gone = 0;
        Object.keys(v).forEach(id => {
          const keep = [], used = {};
          (v[id] || []).forEach(b => {
            if (Date.now() - (b.t || 0) < 120000) return keep.push(b);
            if (b.x) { if (ids.has(b.x)) keep.push(b); else gone++; return; }
            const nm = names[id]; if (!nm) return keep.push(b);
            const sig = nm + ' × ' + b.q + ' @ ' + rp(b.p), re = new RegExp('(^|, )' + reEsc(sig) + '(?=,|$| \\(| —)');
            const cnt = live.filter(t => t.d === b.d && re.test(t.note || '')).length, k2 = sig + '|' + b.d;
            used[k2] = used[k2] || 0;
            if (used[k2] < cnt) { used[k2]++; keep.push(b); } else gone++;
          });
          if (keep.length) out[id] = keep;
        });
        if (gone) { removed += gone; K.setSetting(key, out); }
      });
      if (removed && !P.hidden) setTimeout(draw, 300);
      return removed;
    } catch (e) { return 0; }
  }
  setInterval(() => { if (!document.hidden && S().who) sweepBuys(); }, 30000);
  const dirty = () => false;   // 28.4: budget edits are confirmed and saved one at a time, so nothing is ever left unsaved
  let field = false, mode = 'shop', adding = null;   // mode: 'shop' (live shopping) or 'plan' (budgeted items)
  function open(k, inField, m) { if (k) cur = k; if (m) mode = m; draft = clone(saved().v.lists); editing = null; adding = null; field = !!inField && picks().length > 0; P.hidden = false; draw(); }
  function close() {
    if (field) { field = false; draw(); return; }
    if (editing || adding) { editing = null; adding = null; draw(); return; }
    draft = null; P.hidden = true;
  }
  $('sh-x').onclick = close;
  $('sh-tabs').addEventListener('click', e => { const b = e.target.closest('[data-l]'); if (b) { cur = b.dataset.l; editing = null; adding = null; draw(); } });
  const monthWordOf = () => new Date(ymNow() + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long' });
  function draw() {
    P.classList.toggle('field', field); P.classList.toggle('plan', mode === 'plan' && !field);
    P.querySelector('header b').textContent = field ? 'Shopping now' : mode === 'plan' ? 'Budget items' : 'Shopping';
    if (field) return drawField();
    draft = clone(saved().v.lists);
    const L = LISTS.find(x => x[0] === cur), items = draft[cur] || [], s = saved(), B = buys(), monthWord = monthWordOf(), T = totals(draft), bp = byPerson(draft);
    $('sh-tabs').innerHTML = LISTS.map(l => { const nt = ticked(l[0]).length; return '<button data-l="' + l[0] + '" aria-pressed="' + (l[0] === cur) + '"><b>' + esc(l[1]) + '</b><small>' + (mode === 'plan' ? kes(listTotal(draft, l[0])) + (l[3] ? ' a month' : '') : nt ? nt + ' ticked' : kes(listTotal(draft, l[0]))) + '</small></button>'; }).join('');
    let h = '<div class="shmode" role="tablist"><button role="tab" data-mode="shop" aria-pressed="' + (mode === 'shop') + '"><b>Shop</b><small>Tick, buy and pay</small></button><button role="tab" data-mode="plan" aria-pressed="' + (mode === 'plan') + '"><b>Budget items</b><small>What is budgeted</small></button></div>';
    if (mode === 'plan') {
      h += '<div class="planbanner"><b>BUDGET ITEMS</b><span>These items make up the monthly budget. Every change asks you first, and ' + esc(pname(S().who === 'henry' ? 'essie' : 'henry')) + ' gets a notification.</span>'
        + '<div class="planfig"><span>Supermarket <b>' + kes(T['Supermarket Shopping']) + '</b></span><span>Soko <b>' + kes(T['Soko Shopping']) + '</b></span><span>Medication <b>' + kes(T.Medication) + '</b></span></div>'
        + '<div class="planfig"><span><i class="wtag henry">Henry</i> <b>' + kes(bp.henry) + '</b></span><span><i class="wtag essie">Essie</i> <b>' + kes(bp.essie) + '</b></span></div>'
        + (s.by ? '<small>Last change by ' + esc(pname(s.by)) + ', ' + new Date(s.at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) + (s.v.note ? ': ' + esc(s.v.note) : '') + '</small>' : '') + '</div>';
    } else {
      h += '<div class="shsum">Bought so far in ' + monthWord + ': <b>' + kes(Object.keys(B).reduce((a, id) => a + boughtKes(B, id), 0)) + '</b> of <b>' + kes(T['Supermarket Shopping'] + T['Soko Shopping'] + T.Medication) + '</b> budgeted<small>Tick what you are buying today, from any list and for either of you. Set today\'s quantity and the price you pay; buy a few at a time or in bulk. To change what is budgeted, open Budget items.</small></div>';
    }
    const groups = cur === 'super' ? ['Essential', 'Non-essential'] : [null];
    groups.forEach(g => {
      const rows = items.filter(it => !g || (it.g || 'Essential') === g);
      if (g) h += '<div class="shgrp"><span>' + g + '</span><span>' + (mode === 'plan' ? kes(rows.reduce((a, it) => a + per(it, L[3]), 0)) : '') + '</span></div>';
      rows.forEach(it => {
        const m = L[3] ? Math.max(1, n0(it.m) || 1) : 1, bq = boughtQ(B, it.id), pq = n0(it.q), w = ownerOf(it, cur);
        if (mode === 'plan') {
          h += '<button class="pli' + (editing === it.id ? ' on' : '') + '" data-ed="' + it.id + '"><span class="bdg">Budgeted</span><span class="x"><b>' + esc(it.n) + '</b><small>' + pq + ' × ' + kes(n0(it.p)) + (m > 1 ? ' · lasts ' + m + ' months' : '') + ' · <i class="wtag ' + w + '">' + esc(pname(w)) + '</i></small></span><span class="am">' + kes(per(it, L[3])) + '</span></button>';
          if (editing === it.id) h += editorHtml(it, L, false);
          return;
        }
        const lp = lastPaid(it.id), pk = pickOf(cur, it, B);
        const prog = bq ? '<span class="shprog"><i style="width:' + Math.min(100, pq ? bq / pq * 100 : 100) + '%"></i></span><span class="shpt">' + (bq >= pq && pq ? '✓ ' : '') + 'Bought ' + bq + ' of ' + pq + ' in ' + monthWord + (bq > pq ? ' (' + (bq - pq) + ' extra in stock)' : '') + ' · ' + kes(boughtKes(B, it.id)) + '</span>' : '';
        const lpTxt = lp !== null && lp !== n0(it.p) ? ' · last paid ' + kes(lp) : '';
        h += '<div class="shit' + (bq >= pq && pq && !pk ? ' full' : '') + '"><input type="checkbox" data-tk="' + it.id + '"' + (pk ? ' checked' : '') + ' aria-label="Buy ' + esc(it.n) + ' today"><span class="nm" data-tkl="' + it.id + '"><b>' + esc(it.n) + '</b><small>Budget ' + pq + ' × ' + kes(n0(it.p)) + (m > 1 ? ' every ' + m + ' months' : '') + ' · ' + esc(pname(w)) + lpTxt + '</small>' + prog + '</span></div>';
        if (pk) h += '<div class="shtoday" data-tid="' + it.id + '"><span>Today</span><button data-dq="-1" aria-label="One less">−</button><input data-tq inputmode="decimal" value="' + pk.q + '" aria-label="Quantity today"><button data-dq="1" aria-label="One more">+</button><span>at KES</span><input data-tp inputmode="decimal" value="' + pk.p + '" aria-label="Price each today"><b>' + kes(pk.q * pk.p) + '</b>' + (pk.q > Math.max(0, pk.left) && pq ? '<small>' + (pk.left > 0 ? 'Buying in bulk: ' + (pk.q - pk.left) + ' more than the ' + pk.left + ' left this month' : 'Extra stock: this month\'s ' + pq + ' are already bought') + '. The budget stays the same.</small>' : pk.left > 0 && pk.q < pk.left ? '<small>' + (pk.left - pk.q) + ' left to buy later this month.</small>' : '') + '</div>';
      });
    });
    if (mode === 'plan') h += adding ? editorHtml(adding, L, true) : '<button class="shadd" id="sh-add">+ Add a new budgeted item to ' + esc(L[1]) + '</button>';
    $('sh-body').innerHTML = h;
    const pk = picks(), pkSum = pk.reduce((a, x) => a + x.cost, 0);
    $('sh-bar').innerHTML = mode === 'plan'
      ? '<span>Changes here change the <b>monthly budget</b>. Tap an item to change it.</span><button class="sec" data-mode="shop" id="sh-toshop">Back to Shop</button>'
      : pk.length ? '<span>Today: <b>' + pk.length + (pk.length === 1 ? ' item' : ' items') + '</b> · <b>' + kes(pkSum) + '</b><br><button class="linkish" id="sh-clr" style="min-height:auto;padding:0;font-size:12.5px">Clear ticks</button></span><button class="sec" id="sh-pdf">PDF</button><button class="pri" id="sh-go">Start shopping</button>'
      : '<span>Tick what you are buying today, from any list. Then download a PDF or start shopping.</span>';
    bind();
  }
  function editorHtml(it, L, isNew) {
    const m = L[3] ? Math.max(1, n0(it.m) || 1) : 1, w = ownerOf(it, cur);
    return '<div class="shed' + (isNew ? ' new' : '') + '">' + (isNew ? '<p class="edh">New budgeted item in ' + esc(L[1]) + '</p><div class="whosel"><span>Which list?</span><div class="seg2 seg4">' + LISTS.map(l => '<button data-nl="' + l[0] + '" aria-pressed="' + (l[0] === cur) + '">' + esc(l[1]) + '</button>').join('') + '</div></div>' : '')
      + '<div class="whosel"><span>Whose budget does it go on?</span><div class="seg2"><button data-who="henry" aria-pressed="' + (w === 'henry') + '">Henry</button><button data-who="essie" aria-pressed="' + (w === 'essie') + '">Essie</button></div></div>'
      + '<label class="w">Item<input data-f="n" value="' + esc(it.n || '') + '" placeholder="e.g. Sugar 1kg"></label><label>How many a month<input data-f="q" inputmode="decimal" value="' + n0(it.q) + '"></label><label>Price each (KES)<input data-f="p" inputmode="decimal" value="' + (n0(it.p) || '') + '"></label>'
      + (L[3] ? '<label>Lasts (months)<input data-f="m" inputmode="decimal" value="' + m + '"></label>' : '') + (cur === 'super' ? '<label>Group<select data-f="g"><option' + ((it.g || 'Essential') === 'Essential' ? ' selected' : '') + '>Essential</option><option' + (it.g === 'Non-essential' ? ' selected' : '') + '>Non-essential</option></select></label>' : '')
      + '<div class="row">' + (isNew ? '<button data-cancel="1">Cancel</button><button class="pri2" data-commit="new">Add to budget</button>' : '<button class="del" data-del="' + it.id + '">Remove</button><button data-cancel="1">Cancel</button><button class="pri2" data-commit="edit">Save change</button>') + '</div></div>';
  }
  function readEditor(base) {
    const box = $('sh-body').querySelector('.shed'), o = clone(base);
    box.querySelectorAll('[data-f]').forEach(inp => { const f = inp.dataset.f; o[f] = f === 'n' || f === 'g' ? inp.value.trim() : n0(inp.value); });
    const ws = box.querySelector('[data-who][aria-pressed="true"]'); if (ws) o.w = ws.dataset.who;
    return o;
  }
  function bind() {
    const body = $('sh-body'), L = LISTS.find(x => x[0] === cur);
    P.querySelectorAll('[data-mode]').forEach(b => b.onclick = () => { mode = b.dataset.mode; editing = null; adding = null; draw(); $('sh-body').scrollTop = 0; });
    body.querySelectorAll('[data-tk]').forEach(c => c.onchange = () => { setPick(cur, c.dataset.tk, c.checked ? {} : null); draw(); });
    body.querySelectorAll('[data-tkl]').forEach(l => l.onclick = () => { const c = body.querySelector('[data-tk="' + l.dataset.tkl + '"]'); c.checked = !c.checked; c.onchange(); });
    body.querySelectorAll('.shtoday').forEach(box => {
      const id = box.dataset.tid, qI = box.querySelector('[data-tq]'), pI = box.querySelector('[data-tp]');
      box.querySelectorAll('[data-dq]').forEach(b => b.onclick = () => { setPick(cur, id, { q: Math.max(0.5, n0(qI.value) + +b.dataset.dq) }); draw(); });
      qI.onchange = () => { setPick(cur, id, { q: Math.max(0, n0(qI.value)) }); draw(); };
      pI.onchange = () => { setPick(cur, id, { p: Math.max(0, n0(pI.value)) }); draw(); };
    });
    body.querySelectorAll('[data-ed]').forEach(b => b.onclick = () => { editing = editing === b.dataset.ed ? null : b.dataset.ed; adding = null; draw(); const e = $('sh-body').querySelector('.shed'); if (e) e.scrollIntoView({ block: 'nearest' }); });
    body.querySelectorAll('[data-who]').forEach(b => b.onclick = () => { b.parentNode.querySelectorAll('[data-who]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
    body.querySelectorAll('[data-nl]').forEach(btn => btn.onclick = () => { const v = readEditor(adding), wasDef = v.w === DEF_OWNER[cur]; cur = btn.dataset.nl; const L2 = LISTS.find(x => x[0] === cur); adding = { id: v.id, n: v.n, q: v.q, p: v.p, w: wasDef ? DEF_OWNER[cur] : v.w }; if (L2[3]) adding.m = v.m || 1; if (cur === 'super') adding.g = v.g || 'Essential'; draw(); const e = $('sh-body').querySelector('.shed.new'); if (e) e.scrollIntoView({ block: 'center' }); });
    body.querySelectorAll('[data-cancel]').forEach(b => b.onclick = () => { editing = null; adding = null; draw(); });
    body.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { const it = draft[cur].find(x => x.id === b.dataset.del); confirmChange('remove', it, null); });
    body.querySelectorAll('[data-commit]').forEach(b => b.onclick = () => {
      if (b.dataset.commit === 'new') { const it = readEditor(adding); if (!it.n) return K.toast('Give the item a name'); if (!(it.q > 0) || !(it.p > 0)) return K.toast('Add how many and the price'); adding = it; confirmChange('add', null, it); }
      else { const old = draft[cur].find(x => x.id === editing), it = readEditor(old); if (!it.n) return K.toast('The item needs a name'); confirmChange('edit', old, it); }
    });
    if ($('sh-add')) $('sh-add').onclick = () => { adding = { id: uid(), n: '', q: 1, p: 0, w: DEF_OWNER[cur] }; if (L[3]) adding.m = 1; if (cur === 'super') adding.g = 'Essential'; editing = null; draw(); const f = $('sh-body').querySelector('.shed [data-f="n"]'); if (f) { f.focus(); f.scrollIntoView({ block: 'center' }); } };
    if ($('sh-clr')) $('sh-clr').onclick = () => { clearPicks(); draw(); };
    if ($('sh-pdf')) $('sh-pdf').onclick = pdfDialog;
    if ($('sh-go')) $('sh-go').onclick = () => { field = true; draw(); $('sh-body').scrollTop = 0; };
  }
  /* ---------- 28.6: search across all lists, suggestions as you type ---------- */
  const normS = x => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
  function searchItems(q) {
    const words = normS(q).split(' ').filter(Boolean); if (!words.length) return [];
    const out = [], lists = saved().v.lists;
    LISTS.forEach(([k, name]) => (lists[k] || []).forEach(it => {
      const n = normS(it.n), nc = n.replace(/ /g, ''), toks = n.split(' ');
      if (!words.every(w => n.includes(w) || nc.includes(w))) return;
      let score = 0; words.forEach(w => { score += n.startsWith(w) ? 3 : toks.some(t => t.startsWith(w)) ? 2 : 1; });
      out.push({ k, name, it, score: score + (k === cur ? 0.5 : 0) });
    }));
    return out.sort((a, b) => b.score - a.score || a.it.n.localeCompare(b.it.n)).slice(0, 8);
  }
  const hl = (txt, q) => { let h = esc(txt); normS(q).split(' ').filter(Boolean).sort((a, b) => b.length - a.length).forEach(w => { h = h.replace(new RegExp('(' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>'); }); return h; };
  let sugSel = -1, sugRes = [];
  function drawSug() {
    const q = $('sh-q').value, box = $('sh-sug');
    if (!q.trim()) { box.hidden = true; sugRes = []; return; }
    sugRes = searchItems(q); const B = buys(), tk = {}; LISTS.forEach(([k]) => tk[k] = new Set(ticked(k)));
    let h = sugRes.map((r, i) => { const bq = boughtQ(B, r.it.id), w = ownerOf(r.it, r.k), on = tk[r.k].has(r.it.id);
      return '<button class="sg' + (i === sugSel ? ' sel' : '') + '" data-sg="' + i + '" role="option"><span class="x"><b>' + hl(r.it.n, q) + '</b><small>' + esc(r.name) + ' · ' + n0(r.it.q) + ' × ' + kes(n0(r.it.p)) + ' · ' + esc(pname(w)) + (bq ? ' · bought ' + bq + ' of ' + n0(r.it.q) : '') + '</small></span><span class="st' + (on ? ' on' : '') + '">' + (mode === 'plan' ? 'Edit' : on ? 'Ticked' : 'Tick') + '</span></button>'; }).join('');
    if (q.trim().length >= 2) h += '<button class="sg add' + (sugSel === sugRes.length ? ' sel' : '') + '" data-sg="add"><span class="x"><b>+ Add “' + esc(q.trim()) + '” to the budget</b><small>' + (sugRes.length ? 'Not the one you want? ' : 'No item matches. ') + 'You choose the list and whose budget next</small></span></button>';
    box.innerHTML = h; box.hidden = !h;
    box.querySelectorAll('[data-sg]').forEach(b => b.onmousedown = e => { e.preventDefault(); pickSug(b.dataset.sg); });
  }
  function pickSug(i) {
    const q = $('sh-q').value.trim(); $('sh-q').value = ''; $('sh-sug').hidden = true; sugSel = -1; $('sh-q').blur();
    if (i === 'add') { mode = 'plan'; editing = null; adding = { id: uid(), n: q.replace(/^\w/, c => c.toUpperCase()), q: 1, p: 0, w: DEF_OWNER[cur] }; const L = LISTS.find(x => x[0] === cur); if (L[3]) adding.m = 1; if (cur === 'super') adding.g = 'Essential'; draw(); const f = $('sh-body').querySelector('.shed [data-f="p"]'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } return; }
    const r = sugRes[+i]; if (!r) return; cur = r.k; adding = null;
    if (mode === 'plan') editing = r.it.id;
    else if (!ticked(r.k).includes(r.it.id)) { setPick(r.k, r.it.id, {}); K.toast(r.it.n + ' ticked for today'); }
    draw();
    const tkb = $('sh-body').querySelector('[data-tk="' + r.it.id + '"]'), row = mode === 'plan' ? $('sh-body').querySelector('.pli[data-ed="' + r.it.id + '"]') : tkb && tkb.closest('.shit');
    if (row) { row.scrollIntoView({ block: 'center' }); row.classList.add('hit'); setTimeout(() => row.classList.remove('hit'), 1600); }
    const tb = $('sh-tabs').querySelector('[aria-pressed="true"]'); if (tb) tb.scrollIntoView({ inline: 'nearest', block: 'nearest' });
  }
  $('sh-q').addEventListener('input', () => { sugSel = -1; drawSug(); });
  $('sh-q').addEventListener('focus', drawSug);
  $('sh-q').addEventListener('blur', () => setTimeout(() => { $('sh-sug').hidden = true; }, 150));
  $('sh-q').addEventListener('keydown', e => {
    const n = $('sh-sug').querySelectorAll('[data-sg]').length;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sugSel = n ? (sugSel + (e.key === 'ArrowDown' ? 1 : n - 1 + (sugSel < 0 ? 1 : 0))) % n : -1; drawSug(); }
    else if (e.key === 'Enter') { e.preventDefault(); const b = $('sh-sug').querySelectorAll('[data-sg]')[sugSel < 0 ? 0 : sugSel]; if (b) pickSug(b.dataset.sg); }
    else if (e.key === 'Escape') { $('sh-q').value = ''; drawSug(); $('sh-q').blur(); }
  });
  $('sh-qx').onclick = () => { $('sh-q').value = ''; drawSug(); $('sh-q').focus(); };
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
      const inL = rows.filter(x => x.cart).reduce((a, x) => a + x.got * x.p, 0);
      h += '<div class="shgrp fgrp"><span>' + esc(name) + '</span>' + (inL ? '<button class="fpay" data-pay="' + k + '">Pay ' + esc(name) + ' · ' + kes(inL) + '</button>' : '<span>nothing in cart</span>') + '</div>';
      rows.forEach(x => {
        h += '<div class="fld' + (x.cart ? ' on' : '') + '" data-k="' + k + '" data-id="' + x.it.id + '"><button class="fcart" aria-pressed="' + x.cart + '" aria-label="' + (x.cart ? 'Take out of cart: ' : 'Put in cart: ') + esc(x.it.n) + '">' + (x.cart ? '✓' : '') + '</button>'
          + '<div class="fn"><b>' + esc(x.it.n) + '</b><small>Need ' + x.q + ' at ' + kes(x.p) + (x.w !== S().who ? ' · for ' + esc(pname(x.w)) : '') + '</small>'
          + (x.cart ? '<div class="fgot"><span>Got</span><button data-g="-1" aria-label="One less">−</button><input data-got inputmode="decimal" value="' + x.got + '" aria-label="How many you got"><button data-g="1" aria-label="One more">+</button><span>at</span><input data-fp inputmode="decimal" value="' + x.p + '" aria-label="Price each"></div>' : '') + '</div>'
          + '<b class="fam">' + (x.cart ? kes(x.got * x.p) : kes(x.cost)) + '</b></div>';
      });
    });
    h += '<p class="fhint">Tap the circle as each item goes into your basket. Change Got if you bought fewer or more, and the price if it changed. Pay each list on its own (Sokoni at the market, Supermarket at the till) or Pay all at once. Items on the same budget line are logged together as one entry. Items you do not get stay ticked for next time.</p>';
    $('sh-body').innerHTML = h;
    $('sh-bar').innerHTML = '<button class="sec" id="fd-back">Lists</button>' + (cart.length < pk.length ? '<button class="sec" id="fd-all">All in cart</button>' : '') + '<button class="pri" id="fd-fin"' + (cart.length ? '' : ' disabled') + '>Pay all · ' + kes(inCart) + '</button>';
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
    body.querySelectorAll('[data-pay]').forEach(b => b.onclick = () => logDialog(true, b.dataset.pay));
  }
  function groupsOf(pk) {
    const g = {}; pk.forEach(x => { const key = x.cat + '|' + x.w; (g[key] = g[key] || { cat: x.cat, w: x.w, items: [], amt: 0 }).items.push(x); g[key].amt += x.cost; });
    return Object.values(g);
  }
  function logDialog(onlyCart, listKey) {
    const pk = picks(onlyCart).filter(x => !listKey || x.k === listKey), G = groupsOf(pk), me = S().who, acc = K.ACCTS(), def = acc.find(a => a === 'M-Pesa ' + pname(me)) || acc.find(a => /m-?pesa/i.test(a)) || '';
    if (!pk.length) return;
    const ln = listKey ? LISTS.find(x => x[0] === listKey)[1] : 'today\'s shopping', tot = pk.reduce((a, x) => a + x.cost, 0);
    K.dialog('<h3>Pay for ' + esc(ln) + ' · ' + kes(tot) + '</h3><p>' + pk.length + (pk.length === 1 ? ' item' : ' items') + ' in ' + G.length + (G.length === 1 ? ' tracker entry' : ' tracker entries') + ' (one per budget line and person), logged by you:</p><div class="fx-mql">' + G.map(g => '<div class="fx-al"><div class="x"><b>' + esc(g.cat) + ' · ' + kes(g.amt) + '</b><small>' + (g.w === me ? 'Your budget' : 'For ' + esc(pname(g.w)) + '\'s budget') + ': ' + g.items.map(x => esc(x.it.n) + ' × ' + x.q + ' @ ' + kes(x.p)).join(', ') + '</small></div></div>').join('') + '</div>'
      + '<label style="font-weight:600;font-size:14px">Paid from<select id="lg-a" class="dlg-in" style="font-size:16px"><option value="">No account</option>' + acc.map(a => '<option' + (a === def ? ' selected' : '') + '>' + esc(a) + '</option>').join('') + '</select></label>'
      + '<label style="font-weight:600;font-size:14px">Date<input id="lg-d" type="date" class="dlg-in" value="' + K.todayStr() + '"></label>'
      + '<p style="font-size:13px;color:var(--mute)">Uses the quantities and prices you entered. You can still change an entry later in History.</p><div class="btns"><button class="btn red" id="lg-mp">Pay with M-Pesa</button><button class="btn ghost" id="lg-y">Already paid · log ' + kes(tot) + '</button><button class="btn ghost" id="lg-n">Cancel</button></div>', c => {
      $('lg-n').onclick = c;
      // 36.1: Pay with M-Pesa only when paying from your own M-Pesa; any other account just logs
      const ownMp = 'M-Pesa ' + pname(me), lgT = () => { const o = $('lg-a').value === ownMp && (!K.mpOn || K.mpOn()); $('lg-mp').hidden = !o; $('lg-y').className = o ? 'btn ghost' : 'btn red'; $('lg-y').textContent = (o ? 'Already paid · log ' : 'Log ') + kes(tot); };
      $('lg-a').addEventListener('change', lgT); lgT();
      $('lg-mp').onclick = () => {   // 35.9: pay in the M-PESA app; the items are filed when the SMS arrives
        c();
        const groups = G.map(g => ({ cat: g.cat, w: g.w, amt: Math.round(g.amt * 100) / 100, note: g.items.map(x => x.it.n + ' × ' + x.q + ' @ ' + Math.round(x.p * 100) / 100).join(', ') + (g.w !== me ? ' (for ' + pname(g.w) + '\'s budget)' : ''), items: g.items.map(x => ({ k: x.k, id: x.it.id, q: x.q, p: x.p })) }));
        window.KF && KF.payNow({ kind: 'shop', title: 'Pay ' + ln + ' · ' + kes(tot), amt: tot, label: 'Shopping: ' + ln, payload: { groups, onlyCart: !!onlyCart } });
      };
      $('lg-y').onclick = async () => {
        const acct = $('lg-a').value, d = $('lg-d').value || K.todayStr();
        for (const g of G) {   // 28.7: one entry per budget line and person, listing every item
          const note = g.items.map(x => x.it.n + ' × ' + x.q + ' @ ' + Math.round(x.p * 100) / 100).join(', ') + (g.w !== me ? ' (for ' + pname(g.w) + '\'s budget)' : '');
          const eid = await K.addEntry({ type: 'Expenses', cat: g.cat, amt: String(Math.round(g.amt * 100) / 100), d, acct, note });
          g.items.forEach(x => { x.x = eid; });
        }
        await recordBuys(pk, d);
        c(); if (onlyCart) pk.forEach(x => setPick(x.k, x.it.id, null)); else clearPicks();
        if (onlyCart && !picks(true).length) { if (!picks().length) { LS.set('kibubu-shopcarry', null); field = false; } }
        try { K.sfx && K.sfx(K.sfxFor ? K.sfxFor('Expenses') : 'expense'); } catch (e) {}
        K.toast('Paid ' + kes(tot) + ' for ' + ln + ' · ' + G.length + (G.length === 1 ? ' entry' : ' entries') + ' in the tracker'); if (field && !picks().length) field = false; draw();
      };
    });
  }
  async function payFromIntent(x, d, acct, codeN) {   // 35.9: the M-Pesa SMS for a shopping payment arrived
    const pk = [];
    for (const g of x.groups || []) {
      const eid = await K.addEntry({ type: 'Expenses', cat: g.cat, amt: String(g.amt), d, acct, note: g.note + codeN });
      g.items.forEach(o => pk.push({ k: o.k, it: { id: o.id }, q: o.q, p: o.p, x: eid }));
    }
    await recordBuys(pk, d);
    pk.forEach(o => setPick(o.k, o.it.id, null));
    if (!picks().length) { LS.set('kibubu-shopcarry', null); field = false; }
    if (!P.hidden) draw();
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
  /* 28.4: one budget change at a time, each confirmed: name, quantity, price, months, group, whose budget, add, remove */
  function confirmChange(kind, old, it) {
    const L = LISTS.find(x => x[0] === cur), lists = clone(saved().v.lists), ym = K.todayStr().slice(0, 7);
    if (kind === 'add') lists[cur].push(it);
    else if (kind === 'remove') lists[cur] = lists[cur].filter(x => x.id !== old.id);
    else lists[cur] = lists[cur].map(x => x.id === old.id ? it : x);
    const lines = [];
    if (kind === 'add') lines.push('Add <b>' + esc(it.n) + '</b> (' + n0(it.q) + ' × ' + kes(n0(it.p)) + (L[3] && n0(it.m) > 1 ? ', lasts ' + n0(it.m) + ' months' : '') + ') to <b>' + esc(pname(ownerOf(it, cur))) + '\'s budget</b> in ' + esc(L[1]));
    else if (kind === 'remove') lines.push('Remove <b>' + esc(old.n) + '</b> from ' + esc(pname(ownerOf(old, cur))) + '\'s budget');
    else {
      if (old.n !== it.n) lines.push('Change the name from <b>' + esc(old.n) + '</b> to <b>' + esc(it.n) + '</b>');
      if (n0(old.q) !== n0(it.q)) lines.push('Change the quantity of ' + esc(it.n) + ' from <b>' + n0(old.q) + '</b> to <b>' + n0(it.q) + '</b>');
      if (n0(old.p) !== n0(it.p)) lines.push('Change the price of ' + esc(it.n) + ' from <b>' + kes(n0(old.p)) + '</b> to <b>' + kes(n0(it.p)) + '</b>');
      if (L[3] && Math.max(1, n0(old.m) || 1) !== Math.max(1, n0(it.m) || 1)) lines.push('Change how long ' + esc(it.n) + ' lasts to <b>' + n0(it.m) + ' months</b>');
      if (cur === 'super' && (old.g || 'Essential') !== (it.g || 'Essential')) lines.push('Move ' + esc(it.n) + ' to <b>' + esc(it.g) + '</b>');
      if (ownerOf(old, cur) !== ownerOf(it, cur)) lines.push('Move ' + esc(it.n) + ' from ' + esc(pname(ownerOf(old, cur))) + '\'s budget to <b>' + esc(pname(ownerOf(it, cur))) + '\'s budget</b>');
    }
    if (!lines.length) { editing = null; draw(); return; }
    const T = totals(lists), cp = K.planOf(ym, 'Expenses'), O = {}; Object.keys(T).forEach(c => O[c] = n0(cp[c]));
    const P0 = byPerson(saved().v.lists), P1 = byPerson(lists);
    const imp = Object.keys(T).filter(c => c === L[2] && Math.round(T[c] * 100) !== Math.round(O[c] * 100)).map(c => esc(c) + ': ' + kes(O[c]) + ' → <b>' + kes(T[c]) + '</b>');
    const pimp = ['henry', 'essie'].filter(w => Math.round(P0[w] * 100) !== Math.round(P1[w] * 100)).map(w => esc(pname(w)) + '\'s budget: ' + kes(P0[w]) + ' → <b>' + kes(P1[w]) + '</b>');
    const other = pname(S().who === 'henry' ? 'essie' : 'henry');
    const what = kind === 'add' ? 'add this new item to the budget' : kind === 'remove' ? 'remove this item from the budget' : lines.length > 1 ? 'make these ' + lines.length + ' changes' : (old.n !== it.n ? 'change the name' : n0(old.q) !== n0(it.q) ? 'change the item quantity' : n0(old.p) !== n0(it.p) ? 'change the item price' : 'change this item');
    K.dialog('<h3>Are you sure you want to ' + what + '?</h3><ul class="shchg">' + lines.map(x => '<li>' + x + '</li>').join('') + '</ul>'
      + (imp.length || pimp.length ? '<p style="margin:6px 0;font-size:14px">Monthly budget from ' + new Date(ym + '-01T12:00:00').toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) + ':<br>' + imp.concat(pimp).join('<br>') + '</p>' : '')
      + '<p style="font-size:13px;color:var(--mute)">' + esc(other) + ' gets a notification.</p><div class="btns"><button class="btn red" id="sc-y">Yes, ' + (kind === 'add' ? 'add it' : kind === 'remove' ? 'remove it' : 'change it') + '</button><button class="btn ghost" id="sc-n">No</button></div>', c => {
      $('sc-n').onclick = c;
      $('sc-y').onclick = async () => {
        c(); const s = saved().v, from = !s.from || ym < s.from ? ym : s.from;
        const plain = lines.map(x => x.replace(/<[^>]+>/g, '')).join('; ') + (kind === 'add' ? '' : ' (' + L[1] + ')') + (imp.length ? '. ' + imp.map(x => x.replace(/<[^>]+>/g, '')).join('; ') : '');
        await K.setSetting('shop', { lists, from, note: plain.replace(/&amp;/g, '&').replace(/&#39;/g, "'"), by: S().who, changes: lines.length });
        editing = null; adding = null; K.toast((kind === 'add' ? 'Added to ' + pname(ownerOf(it, cur)) + '\'s budget' : kind === 'remove' ? 'Removed from the budget' : 'Budget item changed') + '. ' + other + ' will be notified.'); draw(); K.render();
      };
    });
  }
  function changes() { return []; }

  /* tell this phone when the other person changed the lists */
  let seenAt = LS.get('kibubu-shopseen', 0);
  function watch() {
    const x = (S().set || {}).shop; if (!x || !S().who) return;
    if (x.at > seenAt) { if (seenAt && x.by && x.by !== S().who) K.toast(((K.PEOPLE[x.by] || {}).name || 'Someone') + ' updated the shopping lists'); seenAt = x.at; LS.set('kibubu-shopseen', seenAt); if (!P.hidden && !editing && !adding && !field) draw(); }
  }

  window.KS = { payFromIntent, sweepBuys, edgeBadge, testAlert: () => { testUntil = Date.now() + 6000; edgeBadge(); buzz(); setTimeout(edgeBadge, 6100); }, openField: () => open(null, true), _pdf: () => makePdf(picks()), open, planFor, covers, sync: () => { sync(); watch(); }, isOpen: () => !P.hidden, close, edgeOpen: () => !panel.hidden, closeEdge, _test: { totals, changes: () => changes() } };
  sync(); setTimeout(() => K.render(), 0);
})();
