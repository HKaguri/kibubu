/* Kibubu 37.3 — desktop layout.
   Turns on when the window is at least 1100px wide (a laptop or desktop browser). Phones and the Android app never see it.
   It does not change any data or app logic: it adds a sidebar, lays the existing screens out in columns,
   turns the full-screen panels into side drawers and adds keyboard shortcuts. Everything else is the same Kibubu. */
(() => {
  const $ = id => document.getElementById(id);
  const root = document.documentElement;
  const mq = matchMedia('(min-width:1100px)');
  const K = () => window.K || {};
  const SW = 256;   // sidebar width

  const I = {
    home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
    budget: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    savings: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>',
    history: '<path d="M12 7v5l3 2"/><circle cx="12" cy="12" r="9"/>',
    shop: '<path d="M4 5h2l2 11h11l2-8H7"/><circle cx="10" cy="20" r="1.3"/><circle cx="17" cy="20" r="1.3"/>',
    calc: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8M8 12h1M12 12h1M16 12h0M8 16h1M12 16h1M16 15v2"/>',
    pay: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 15h4"/>',
    plan: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    mpesa: '<path d="M4 6h16v12H4z"/><path d="m4 7 8 6 8-6"/>',
    goals: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="4"/><circle cx="12" cy="12" r=".6"/>',
    recur: '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5"/><path d="M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H5a3 3 0 0 0 3 4M16 6h3a3 3 0 0 1-3 4M12 13v4M8 20h8"/>',
    bills: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>',
    report: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 17v-3M12 17v-6M15 17v-4"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
    pig: '<path d="M5 11a7 6 0 0 1 12-3l3-1-1 3.5a6 6 0 0 1 1 3.5h1v3h-2.2a7 7 0 0 1-2.8 2.2V21h-3v-1.3a8 8 0 0 1-3 0V21H6v-2.5A6 6 0 0 1 5 11z"/><circle cx="15" cy="11" r=".7"/>',
    journal: '<path d="M6 3h11a2 2 0 0 1 2 2v16H7a2 2 0 0 1-2-2V4a1 1 0 0 1 1-1z"/><path d="M5 18a2 2 0 0 1 2-2h12M9 7h6M9 11h4"/>',
    keys: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h0M10 10h0M14 10h0M18 10h0M7 14h10"/>'
  };
  const svg = k => '<svg viewBox="0 0 24 24" aria-hidden="true">' + I[k] + '</svg>';

  /* ---------------- styles ---------------- */
  const css = `
#dside,#dscrim,#dkeys{display:none}
html.desk{--sw:${SW}px;--dpad:44px;--dmax:1320px;--dgut:max(var(--dpad),calc((100vw - var(--sw) - var(--dmax)) / 2 + var(--dpad)))}
html.desk body{font-size:15px}
html.desk .num,html.desk .tx .a,html.desk .stat b,html.desk .bud .h span{font-variant-numeric:tabular-nums lining-nums}

/* ---- sidebar ---- */
html.desk.dopen #dside{display:flex}
#dside{position:fixed;left:0;top:0;bottom:0;width:var(--sw);z-index:22;flex-direction:column;background:var(--bg);border-right:1px solid var(--line);padding:22px 14px 16px;overflow-y:auto;scrollbar-width:thin}
#dside .dmark{display:flex;align-items:baseline;gap:8px;padding:0 10px 18px}
#dside .dmark b{font:900 40px/.8 var(--fh);letter-spacing:-.035em;color:var(--ink)}
#dside .dmark small{font-size:12px;color:var(--mute);font-weight:600;line-height:1.2}
#dside .dnew{display:flex;align-items:center;gap:10px;height:44px;border-radius:12px;background:var(--red);color:var(--on-acc,#111);font-weight:700;padding:0 12px 0 14px;margin:0 0 18px;box-shadow:0 1px 0 rgba(255,255,255,.15) inset,0 6px 18px color-mix(in srgb,var(--red) 30%,transparent);transition:filter .15s,transform .1s}
#dside .dnew:hover{filter:brightness(1.06)}#dside .dnew:active{transform:translateY(1px)}
#dside .dnew svg{width:18px;height:18px;stroke-width:2.6}
#dside .dnew span{flex:1;text-align:left}
#dside kbd,#dkeys kbd,.dkbd{font:600 11.5px/1 var(--fb);border-radius:6px;padding:4px 6px;min-width:22px;text-align:center;display:inline-block;background:color-mix(in srgb,currentColor 14%,transparent);color:inherit;opacity:.85}
#dside nav{display:grid;gap:2px}
#dside .dlab{font-size:12.5px;font-weight:600;color:var(--mute);padding:16px 12px 6px}
#dside .di{position:relative;display:flex;align-items:center;gap:12px;height:36px;padding:0 12px;border-radius:10px;color:color-mix(in srgb,var(--ink) 78%,var(--mute));font-weight:600;font-size:14.5px;text-align:left;width:100%;transition:background .12s,color .12s}
#dside .di svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round;flex:none;opacity:.9}
#dside .di:hover{background:color-mix(in srgb,var(--ink) 6%,transparent);color:var(--ink)}
#dside .di[aria-current=page]{background:color-mix(in srgb,var(--ink) 9%,transparent);color:var(--ink)}
#dside .di[aria-current=page]::before{content:"";position:absolute;left:-14px;top:8px;bottom:8px;width:3px;border-radius:0 3px 3px 0;background:var(--red)}
#dside .di .dk{margin-left:auto;font-size:11.5px;color:var(--mute);font-weight:600;opacity:0;transition:opacity .12s}
#dside .di:hover .dk{opacity:1}
#dside .di .dbadge{margin-left:auto;background:var(--red);color:var(--on-acc,#111);font-size:11.5px;font-weight:800;border-radius:999px;padding:1px 8px;min-width:22px;text-align:center}
#dside .dfoot{margin-top:auto;padding-top:16px;display:grid;gap:10px}
#dside .dsave{display:flex;align-items:center;gap:12px;padding:12px;border-radius:14px;background:var(--card);border:1px solid var(--line);text-align:left;width:100%}
#dside .dsave svg{width:22px;height:22px;fill:none;stroke:var(--red);stroke-width:1.8;stroke-linejoin:round;flex:none}
#dside .dsave b{display:block;font:800 22px/1 var(--fh);color:var(--ink);font-variant-numeric:tabular-nums}
#dside .dsave small{display:block;font-size:12px;color:var(--mute);font-weight:600;margin-top:3px}
#dside .dsync{font-size:12px;color:var(--mute);padding:0 6px;display:flex;align-items:center;gap:8px;min-height:18px}
#dside .dsync i{width:7px;height:7px;border-radius:50%;background:var(--pos,#4cc38a);flex:none}
#dside .dsync.wait i{background:var(--red)}#dside .dsync.off i{background:var(--mute)}
#dside .dme{display:flex;align-items:center;gap:10px;padding:8px;border-radius:14px;border:1px solid var(--line)}
#dside .dme .dav{width:36px;height:36px;border-radius:50%;overflow:hidden;display:grid;place-items:center;font:900 18px/1 var(--fh);background:var(--ink);color:var(--bg);flex:none}
#dside .dme .dav img{width:100%;height:100%;object-fit:cover}
#dside .dme button.dwho{flex:1;text-align:left;line-height:1.2}
#dside .dme .dwho b{display:block;font-size:14px}
#dside .dme .dwho small{font-size:12px;color:var(--mute);font-weight:600}
#dside .dme .dic{width:34px;height:34px;border-radius:10px;display:grid;place-items:center;color:var(--mute)}
#dside .dme .dic:hover{background:color-mix(in srgb,var(--ink) 7%,transparent);color:var(--ink)}
#dside .dme .dic svg{width:18px;height:18px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
#dside .dme .dic[aria-current=page]{color:var(--ink);background:color-mix(in srgb,var(--ink) 9%,transparent)}

@media (max-height:860px){#dside{padding-top:16px}#dside .dmark{padding-bottom:12px}#dside .dnew{margin-bottom:10px}#dside .di{height:32px}#dside .dlab{padding-top:10px}#dside .dsave{display:none}#dside .dfoot{padding-top:10px;gap:8px}}
/* ---- app frame ---- */
html.desk #app{margin-left:var(--sw);padding-bottom:56px;min-height:100vh}
html.desk #tabs,html.desk #edgetab,html.desk #svbub,html.desk #meav{display:none!important}
html.desk header.top{position:sticky;top:0;z-index:15;max-width:none;margin:0;padding:22px var(--dgut) 18px;background:color-mix(in srgb,var(--bg) 86%,transparent);-webkit-backdrop-filter:blur(16px) saturate(1.2);backdrop-filter:blur(16px) saturate(1.2);border-bottom:1px solid transparent;transition:border-color .2s}
html.desk.dscrolled header.top{border-bottom-color:var(--line)}
html.desk header.top>*{flex:none}html.desk header.top .hi{flex:1}
html.desk header.top .hi b{font:800 30px/1 var(--fh);letter-spacing:-.01em}
html.desk header.top .hi span{font-size:13.5px;display:block;margin-top:4px}
html.desk header.top .monthbar button:hover{background:color-mix(in srgb,var(--ink) 8%,transparent)}
html.desk main{max-width:var(--dmax);margin:0 auto;padding:0}
html.desk .view{padding:8px var(--dpad) 0;max-width:var(--dmax)}
html.desk .sync{max-width:var(--dmax);margin:0 auto;padding:0 var(--dpad) 10px}
html.desk .sync.pending{margin:0 var(--dpad) 12px;width:auto}
html.desk h2.sec{margin-top:0}

/* ---- Home: plan + insight side by side, then a two-column dashboard ---- */
html.desk #v-home{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:24px 28px;align-items:start}
html.desk #v-home>*{grid-column:1/-1;margin:0!important}
html.desk #v-home{grid-template-rows:min-content auto auto}
html.desk #v-home>#hero{grid-column:1/span 7;grid-row:1/3;min-height:360px}
html.desk #v-home>#ai-home{grid-column:8/-1;grid-row:1;align-self:start}
html.desk #v-home>#ai-home>*{margin:0!important}
html.desk #v-home>#basenote{grid-row:4}
html.desk #v-home>.dhl{grid-column:1/span 7;grid-row:3;display:flex;flex-direction:column;gap:24px}
html.desk #v-home>.dhl>*{margin:0!important}
html.desk #v-home>.dhl>.stats{order:-3}
html.desk #v-home>.dhl>.dhq{order:-2;margin:4px 0 -12px!important}
html.desk #v-home>.dhl>#quick{order:-1;flex-wrap:wrap;overflow:visible}
html.desk #fx-home .fx-tools{display:none!important}
html.desk #v-home>.dhrw{grid-column:8/-1;grid-row:2/4;display:block;align-self:start}
html.desk #v-home>.dhrw>h2.sec{margin:0 0 6px!important}
html.desk #v-home #fx-home:empty{display:none}

/* ---- Budget: two columns of categories ---- */
html.desk #v-budget{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:0 28px;align-items:start}
html.desk #v-budget>*{grid-column:1/-1}
html.desk #budh1{font-size:44px}
html.desk #budlist{display:grid;grid-template-columns:1fr 1fr;column-gap:48px;align-items:start}
html.desk #budlist>:not(.bud){grid-column:1/-1}
html.desk #fx-trends{margin-top:20px}

/* ---- Savings ---- */
html.desk #v-savings{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:20px 28px;align-items:start}
html.desk #v-savings>*{grid-column:1/-1;margin:0!important}
html.desk #v-savings>.svh{grid-column:1/span 7;grid-row:1/span 2;min-height:100%}
html.desk #v-savings>#svper{grid-column:8/-1;grid-row:1;align-self:start}
html.desk #v-savings>.ringrow{grid-column:8/-1;grid-row:2;align-self:stretch}
html.desk #v-savings>#fx-goals{grid-column:1/-1}
html.desk #v-savings>.dsv-l{grid-column:1/span 7;display:block}
html.desk #v-savings>.dsv-r{grid-column:8/-1;display:block}
html.desk #v-savings>.dsv-l>h2.sec:first-child,html.desk #v-savings>.dsv-r>h2.sec:first-child{margin-top:8px}

/* ---- History: filters on the left, entries on the right ---- */
.dfilt,.dhl,.dhrw,.dsv-l,.dsv-r{display:contents}
html.desk #v-history{display:grid;grid-template-columns:300px minmax(0,1fr);gap:0 40px;align-items:start}
html.desk #v-history>#histh1,html.desk #v-history>#hsum{grid-column:1/-1}
html.desk #v-history>#histh1{font-size:44px}
html.desk #v-history>.dfilt{display:grid;gap:12px;align-content:start;position:sticky;top:104px;grid-column:1;padding:4px 0 24px}
html.desk #v-history>.dfilt>*{margin:0!important}
html.desk #v-history>.dfilt .chips{flex-wrap:wrap;overflow:visible}
html.desk #v-history>#hist{grid-column:2;min-width:0}
html.desk #hist .tx{border-radius:12px;padding-left:10px;padding-right:12px;transition:background .12s}
html.desk #hist .tx:hover,html.desk #recent .tx:hover{background:color-mix(in srgb,var(--ink) 5%,transparent)}

/* ---- Me ---- */
html.desk #v-me{max-width:1040px}
html.desk #v-me .setgrid{grid-template-columns:repeat(4,minmax(0,1fr))!important}
html.desk #v-me .card.frame .pics{max-width:560px}

/* ---- the entry sheet becomes a centred window ---- */
html.desk .sheet{left:calc(50% + var(--sw) / 2)!important;right:auto!important;top:50%!important;bottom:auto!important;width:min(640px,calc(100vw - var(--sw) - 64px))!important;max-width:none!important;max-height:min(880px,calc(100vh - 48px))!important;margin:0!important;border-radius:24px!important;transform:translate(-50%,-47%) scale(.98)!important;opacity:0;transition:transform .22s cubic-bezier(.2,.9,.3,1),opacity .18s!important;box-shadow:0 30px 90px rgba(0,0,0,.45),0 0 0 1px var(--line)!important;padding:16px 18px 18px!important}
html.desk .sheet.on{transform:translate(-50%,-50%)!important;opacity:1}
html.desk .scrim{left:0}

/* ---- full-screen tools become a drawer on the right ---- */
html.desk #aipanel,html.desk #calcp,html.desk #shopp,html.desk #mp{left:auto!important;right:0;width:min(620px,calc(100vw - var(--sw)));border-left:1px solid var(--line);box-shadow:-24px 0 80px rgba(0,0,0,.35);animation:ddraw .26s cubic-bezier(.2,.9,.3,1)}
@keyframes ddraw{from{transform:translateX(40px);opacity:0}}
html.desk.ddrawer #dscrim{display:block;position:fixed;inset:0;z-index:54;background:color-mix(in srgb,var(--bg) 30%,rgba(0,0,0,.5));-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}
html.desk #svpanel{left:calc(var(--sw) + 12px)!important;right:auto!important;top:auto!important;bottom:150px!important;transform:none!important;width:320px}
html.desk #toast{left:calc(50% + var(--sw) / 2)}
html.desk .banner{left:calc(var(--sw) + 24px);right:24px}
html.desk #dlgbox{max-width:520px}

/* ---- keyboard shortcuts card ---- */
html.desk #dkeys:not([hidden]){display:grid;position:fixed;inset:0;z-index:66;place-items:center;background:color-mix(in srgb,var(--bg) 30%,rgba(0,0,0,.55));-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
#dkeys .dkb{width:min(520px,calc(100vw - 48px));background:var(--bg);color:var(--ink);border:1px solid var(--line);border-radius:20px;padding:24px 26px;box-shadow:0 30px 90px rgba(0,0,0,.45)}
#dkeys h3{font:800 26px/1 var(--fh);margin:0 0 14px}
#dkeys dl{display:grid;grid-template-columns:1fr auto;gap:0;margin:0}
#dkeys dt,#dkeys dd{padding:9px 0;border-top:1px solid var(--line);margin:0}
#dkeys dt{font-weight:600}#dkeys dd{text-align:right;color:var(--mute)}
#dkeys dd kbd{margin-left:4px}
#dkeys p{margin:14px 0 0;color:var(--mute);font-size:13px}

/* ---------------- lock screen: poster on the left, unlock panel on the right ---------------- */
html.desk #lock{display:grid;grid-template-columns:minmax(0,1fr) 560px;grid-template-rows:auto auto 1fr;overflow:hidden;padding:0}
html.desk #lock .mark{grid-column:1;font-size:clamp(150px,15vw,250px);margin:56px 0 0 52px}
html.desk #lock .tag{grid-column:1;margin:22px 0 0 64px;font-size:19px;max-width:34ch}
html.desk #lock .quote{grid-column:1;align-self:end;margin:0 0 64px 64px;max-width:620px}
html.desk #lock .quote p{font-size:clamp(30px,2.6vw,42px)}
html.desk #lock .disc{left:calc(100vw - 560px);top:-35vh;right:auto;bottom:auto;width:170vh;height:170vh;max-width:none;max-height:none}
html.desk #lock .lkart svg{right:auto;left:30%;top:12%;width:44%;max-width:620px}
html.desk #lock .lkart.note svg{left:0;width:calc(100% - 560px);height:70%}
html.desk #lock .lkart.coin svg{left:34%;width:46%;max-width:none;top:8%}
html.desk #lock .lknum{right:auto;left:calc(100vw - 560px - 120px);top:28px}
html.desk #lock .body{grid-column:2;grid-row:1/-1;align-self:center;margin:0;padding:0 0 0 110px;width:450px;gap:20px}
html.desk #lock .pad{grid-template-columns:repeat(3,84px);gap:14px}
html.desk #lock .pad button{height:62px;border-radius:18px;transition:background .12s,transform .08s}
html.desk #lock .pad button:hover{background:color-mix(in srgb,var(--lk-on) 22%,transparent)}
html.desk #kp button.dhit{filter:brightness(1.25)}
html.desk #lock .pad button.dhit{background:var(--lk-on);color:var(--lk-disc);transform:scale(.95)}
html.desk #lock #lockmsg{max-width:340px}
html.desk #lock .dkhint{font-size:12.5px;font-weight:600;opacity:.7;text-align:center}
html.desk #lock.karibu .mark{font-size:44px;margin:48px 0 0 64px}
html.desk #lock.karibu .tag{margin:auto 0 0 64px;align-self:end;max-width:640px}
html.desk #lock.karibu .kgreet{font-size:clamp(56px,5.4vw,88px)}
html.desk #lock.karibu .quote{margin:28px 0 64px 64px;max-width:560px}
html.desk #lock.karibu{grid-template-rows:auto 1fr auto}
html.desk #lock.karibu .body{padding:40px 36px;width:420px;margin-right:60px;justify-self:end;border-radius:32px;background:rgba(255,255,255,.14);-webkit-backdrop-filter:blur(24px);backdrop-filter:blur(24px);box-shadow:inset 0 0 0 1px rgba(255,255,255,.22),0 30px 80px -30px rgba(0,0,0,.45)}
html.desk #lock.karibu[data-look=hearth] .body{background:rgba(255,236,210,.06)}
html.desk #lock.karibu .pad{grid-template-columns:repeat(3,76px)}
html.desk #lock.karibu .pad button{width:76px;height:76px}
html.desk #setup{display:grid;grid-template-columns:minmax(0,1fr) 520px;align-items:center;padding:0 72px}
html.desk #setup .disc{display:none}
html.desk #setup .mark{display:block;font:900 clamp(150px,15vw,250px)/.8 var(--fh);letter-spacing:-.04em;color:#111;position:static}
html.desk #setup .body{margin:0!important;max-width:none!important}
`;

  /* ---------------- build ---------------- */
  const st = document.createElement('style'); st.id = 'deskcss'; st.textContent = css; document.body.appendChild(st);

  const TOOLS = [
    ['shop', 'Shopping', () => edge('shop')],
    ['pay', 'Pay', () => edge('pay')],
    ['mpesa', 'M-Pesa messages', () => edge('mpesa')],
    ['plan', 'Money plan', () => edge('money')],
    ['journal', 'Money journal', () => window.KJ && KJ.open()],
    ['calc', 'Calculator', () => edge('calc')],
    ['goals', 'Goals', () => tool('goals')],
    ['recur', 'Recurring', () => tool('rec')],
    ['bills', 'Bills & debts', () => tool('debts')],
    ['trophy', 'Challenges', () => tool('ch')],
    ['report', 'Report', () => tool('report')],
    ['report', 'Statement check', () => tool('stmt')]
  ];
  const side = document.createElement('aside');
  side.id = 'dside'; side.setAttribute('aria-label', 'Kibubu');
  side.innerHTML =
    '<div class="dmark"><b>kibubu</b><small>family<br>money box</small></div>' +
    '<button class="dnew" id="dnew">' + svg('plus') + '<span>New entry</span><kbd>N</kbd></button>' +
    '<nav aria-label="Sections">' +
      [['home', 'Home', '1'], ['budget', 'Budget', '2'], ['savings', 'Savings', '3'], ['history', 'History', '4']]
        .map(([k, n, key]) => '<button class="di" data-dgo="' + k + '">' + svg(k) + n + '<span class="dk">' + key + '</span></button>').join('') +
      '<div class="dlab">Tools</div>' +
      TOOLS.map(([k, n], i) => '<button class="di" data-dtool="' + i + '">' + svg(k) + n + (k === 'mpesa' ? '<span class="dbadge" id="dmq" hidden></span>' : '') + '</button>').join('') +
    '</nav>' +
    '<div class="dfoot">' +
      '<button class="dsave" id="dsave" hidden>' + svg('pig') + '<span><b id="dsavev"></b><small>in savings · open details</small></span></button>' +
      '<div class="dsync" id="dsync" role="status"><i></i><span></span></div>' +
      '<div class="dme"><span class="dav" id="dav"></span><button class="dwho" id="dwho"><b id="dname"></b><small>Settings</small></button>' +
      '<button class="dic" id="dset" aria-label="Settings" title="Settings">' + svg('gear') + '</button>' +
      '<button class="dic" id="dlock" aria-label="Lock Kibubu" title="Lock (L)">' + svg('lock') + '</button></div>' +
    '</div>';
  document.body.appendChild(side);

  const scrim = document.createElement('div'); scrim.id = 'dscrim'; document.body.appendChild(scrim);
  const keys = document.createElement('div'); keys.id = 'dkeys'; keys.hidden = true; keys.setAttribute('role', 'dialog'); keys.setAttribute('aria-label', 'Keyboard shortcuts');
  keys.innerHTML = '<div class="dkb"><h3>Keyboard shortcuts</h3><dl>' +
    [['New entry', 'N'], ['Type the amount, then save', '0–9 Enter'], ['Home, Budget, Savings, History', '1 2 3 4'], ['Profile and settings', '5'], ['Search entries', '/'], ['Previous or next month', '[ ]'], ['Hide or show balances', 'H'], ['Ask Kibubu', 'A'], ['Lock Kibubu', 'L'], ['Close a window', 'Esc'], ['This list', '?']]
      .map(([a, b]) => '<dt>' + a + '</dt><dd>' + b.split(' ').map(x => '<kbd>' + x + '</kbd>').join('') + '</dd>').join('') +
    '</dl><p>On the lock screen, type your PIN on the keyboard.</p></div>';
  document.body.appendChild(keys);
  keys.onclick = e => { if (e.target === keys) keys.hidden = true; };

  /* ---------------- actions ---------------- */
  const clickTab = t => { const b = document.querySelector('#tabs [data-go="' + t + '"]'); if (b) b.click(); else try { K().go(t); } catch (e) {} };
  function edge(what) {
    const tab = $('edgetab'); if (!tab) return;
    tab.click();
    setTimeout(() => { const b = document.querySelector('#edgepanel [data-e="' + what + '"]'); if (b) b.click(); else try { window.KS && KS.closeEdge(); } catch (e) {} }, 0);
  }
  function tool(t) {   // the plan tools listen for clicks on any [data-tool] button
    const b = document.createElement('button'); b.dataset.tool = t; b.hidden = true; document.body.appendChild(b); b.click(); b.remove();
  }
  const openMe = () => $('meav') && $('meav').click();
  side.addEventListener('click', e => {
    const g = e.target.closest('[data-dgo]'); if (g) { closeAll(); clickTab(g.dataset.dgo); scrollTo({ top: 0 }); return; }
    const t = e.target.closest('[data-dtool]'); if (t) { closeAll(); TOOLS[+t.dataset.dtool][2](); }
  });
  $('dnew').onclick = () => { closeAll(); $('addbtn') && $('addbtn').click(); };
  $('dwho').onclick = $('dset').onclick = () => { closeAll(); openMe(); scrollTo({ top: 0 }); };
  $('dlock').onclick = () => { closeAll(); try { K().lock(); } catch (e) {} };
  $('dsave').onclick = e => { e.stopPropagation(); setTimeout(() => $('svbub') && $('svbub').click(), 0); };

  /* ---------------- keep the sidebar in step ---------------- */
  function sync() {
    const open = !$('app').hidden; root.classList.toggle('dopen', open);
    const cur = document.querySelector('#tabs [aria-current=page]'), t = cur && cur.dataset.go;
    const meOn = !!$('v-me') && !$('v-me').hidden;
    side.querySelectorAll('[data-dgo]').forEach(b => b.setAttribute('aria-current', !meOn && b.dataset.dgo === t ? 'page' : 'false'));
    $('dset').setAttribute('aria-current', meOn ? 'page' : 'false');
    const av = $('meav'); if (av) { $('dav').innerHTML = av.innerHTML; }
    try { const w = K().S && K().S.who; $('dname').textContent = w ? K().PEOPLE[w].name : ''; } catch (e) {}
    const sb = $('svbub'); const sv = sb && !sb.hidden && sb.textContent.trim();
    $('dsave').hidden = !sv;
    if (sv) { const m = sb.textContent.replace(/\s+/g, ' ').match(/([\d.,]+\s*[KM]?)/); $('dsavev').textContent = 'KES ' + (m ? m[1].trim() : ''); }
    let n = 0; try { n = window.KF && KF.mqCount ? KF.mqCount() : 0; } catch (e) {}
    $('dmq').hidden = !n; $('dmq').textContent = n > 99 ? '99+' : n;
    try {
      const C = window.KibubuGo && KibubuGo.Cloud, s = C.state(), line = C.statusLine();
      const el = $('dsync'); el.className = 'dsync' + (!s.online ? ' off' : s.pending || s.err ? ' wait' : '');
      el.querySelector('span').textContent = !s.configured ? 'Family sync is off' : !s.online ? 'Offline · saved on this computer' : s.busy ? 'Syncing…' : line ? line : s.last ? 'Synced ' + ago(s.last) : 'Connecting…';
    } catch (e) {}
    const drawer = ['aipanel', 'calcp', 'shopp', 'mp', 'jnp'].some(id => $(id) && !$(id).hidden);
    root.classList.toggle('ddrawer', drawer);
  }
  function ago(t) { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; }
  let pend = false;
  const soon = () => { if (pend) return; pend = true; requestAnimationFrame(() => { pend = false; sync(); }); };
  new MutationObserver(soon).observe(document.body, { subtree: true, attributes: true, attributeFilter: ['hidden', 'aria-current'], childList: false });
  ['svbub', 'meav'].forEach(id => $(id) && new MutationObserver(soon).observe($(id), { childList: true, subtree: true, characterData: true }));
  try { KibubuGo.Cloud.on(soon); } catch (e) {}
  setInterval(sync, 20000);
  addEventListener('scroll', () => root.classList.toggle('dscrolled', scrollY > 4), { passive: true });

  /* the drawer scrim closes whichever tool is open */
  const CLOSE = { aipanel: 'aiclose', calcp: 'calc-x', shopp: 'sh-x', mp: 'mp-x', jnp: 'jn-x' };
  function closeDrawer() {
    for (const id of Object.keys(CLOSE)) if ($(id) && !$(id).hidden) { const b = $(CLOSE[id]); if (b) b.click(); else $(id).hidden = true; return true; }
    return false;
  }
  scrim.onclick = closeDrawer;
  function closeAll() {
    keys.hidden = true;
    if ($('dlg') && !$('dlg').hidden) $('dlg').hidden = true;
    closeDrawer();
    if ($('sheet') && !$('sheet').hidden) { const c = $('cancel'); if (c) c.click(); }
    if ($('svpanel') && !$('svpanel').hidden && $('svbub')) $('svbub').click();
  }

  /* ---------------- History: group the filters so they can stay in view ---------------- */
  (function wrapFilters() {
    const v = $('v-history'), list = $('hist'); if (!v || !list || v.querySelector('.dfilt')) return;
    const box = document.createElement('div'); box.className = 'dfilt';
    ['hsearch', 'htype', 'fx-hfilter'].forEach(id => { const el = $(id); if (el && el.parentElement === v) box.appendChild(el); });
    const hint = v.querySelector(':scope > .histhint'); if (hint) box.appendChild(hint);
    v.insertBefore(box, list);
  })();
  /* Home and Savings: group runs of blocks into two columns. On a phone the groups are invisible (display:contents), so nothing moves. */
  function wrapRun(first, last, cls) {
    if (!first || !last || first.parentElement !== last.parentElement || first.parentElement.classList.contains(cls)) return;
    const box = document.createElement('div'); box.className = cls;
    first.parentElement.insertBefore(box, first);
    let n = first; while (n) { const nx = n.nextElementSibling; box.appendChild(n); if (n === last) break; n = nx; }
  }
  (function tagViews() {
    const v = $('v-home');
    if (v) {
      const q = $('quick'), r = $('recent');
      [...v.children].forEach(h => { if (h.matches('h2.sec')) { if (q && h.nextElementSibling === q) h.classList.add('dhq'); if (r && h.nextElementSibling === r) h.classList.add('dhr'); } });
      const duo = v.querySelector(':scope > .duo'), hr = v.querySelector(':scope > .dhr');
      wrapRun($('fx-home'), duo, 'dhl'); wrapRun(hr, r, 'dhrw');
    }
    const sv = $('v-savings');
    if (sv) {
      const ring = sv.querySelector(':scope > .ringrow'), first = ring && ring.nextElementSibling, lad = $('ladder'), acc = $('svacc');
      const accH = acc && acc.previousElementSibling && acc.previousElementSibling.matches('h2.sec') ? acc.previousElementSibling : acc;
      wrapRun(first, lad, 'dsv-l'); wrapRun(accH, $('svnote') || acc, 'dsv-r');
    }
  })();

  /* ---------------- Pay on a computer: the money still moves on the phone ---------------- */
  const mobileUA = /Android|iPhone|iPad/i.test(navigator.userAgent);
  new MutationObserver(() => {
    if (!mq.matches || mobileUA) return;
    const box = $('dlgbox'); if (!box) return;
    const how = box.querySelector('#py-how');
    if (how && !how.dataset.desk) {
      how.dataset.desk = '1';
      how.querySelectorAll('[data-go="stk"],[data-go="app"],#py-help').forEach(b => b.hidden = true);
      const u = how.querySelector('[data-go="ussd"]'); if (u) { u.textContent = 'Pay from my phone'; u.className = 'btn red'; }
      const h = box.querySelector('.pyhint'); if (h && h.firstChild && h.firstChild.nodeType === 3) h.firstChild.textContent = 'On a computer, Kibubu shows what to type on your phone and waits for the M-Pesa SMS. When it arrives, the payment is filed for you, with the transaction cost. ';
    }
    const go = box.querySelector('#pc-go'); if (go && !go.dataset.desk) { go.dataset.desk = '1'; go.textContent = 'Done, I will pay on my phone'; }
  }).observe($('dlgbox') || document.body, { childList: true, subtree: true });

  /* ---------------- lock and setup wording ---------------- */
  function lockBits() {
    const lk = $('lock'); if (!lk) return;
    let h = lk.querySelector('.dkhint');
    if (!h) { h = document.createElement('div'); h.className = 'dkhint'; h.textContent = 'You can type your PIN on the keyboard'; const pad = $('pinpad'); pad && pad.parentElement.insertBefore(h, pad.nextSibling); }
    h.hidden = !mq.matches;
    const t = document.querySelector('#setup h2'), p = document.querySelector('#setup p');
    if (t && !t.dataset.ph) { t.dataset.ph = t.textContent; p.dataset.ph = p.textContent; }
    if (t) { t.textContent = mq.matches ? 'Set up Kibubu on this computer' : t.dataset.ph; p.textContent = mq.matches ? 'Type your first name and the family code. Kibubu then confirms it is you with a code on your WhatsApp, once.' : p.dataset.ph; }
  }

  /* ---------------- keyboard ---------------- */
  const typing = el => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName));
  document.addEventListener('keydown', e => {
    if (!mq.matches || e.ctrlKey || e.metaKey || e.altKey) return;
    const lockOn = $('lock') && !$('lock').hidden;
    if (e.key === 'Escape') {
      if (!keys.hidden) { keys.hidden = true; e.preventDefault(); return; }
      if (closeDrawer()) { e.preventDefault(); return; }
      if ($('svpanel') && !$('svpanel').hidden) { const sc = $('svscrim'); if (sc && !sc.hidden) sc.click(); else $('svbub').click(); e.preventDefault(); return; }
      if ($('sheet') && !$('sheet').hidden && !typing(document.activeElement)) { $('cancel') && $('cancel').click(); e.preventDefault(); return; }
      if ($('dlg') && !$('dlg').hidden) { $('dlg').hidden = true; e.preventDefault(); return; }
      return;
    }
    if (typing(document.activeElement)) return;
    if (lockOn) {
      if (($('dlg') && !$('dlg').hidden) || ($('verify') && !$('verify').hidden)) return;
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? 'del' : null;
      if (!k) return;
      const b = document.querySelector('#pinpad [data-k="' + (k === 'del' ? '⌫' : k) + '"]');
      if (b) { e.preventDefault(); b.click(); b.classList.add('dhit'); setTimeout(() => b.classList.remove('dhit'), 120); }
      return;
    }
    if ($('app').hidden) return;
    /* typing an amount straight into the entry window */
    if ($('sheet') && !$('sheet').hidden && ($('dlg') ? $('dlg').hidden : true)) {
      const k = /^\d$/.test(e.key) ? e.key : e.key === 'Backspace' ? '⌫' : null;
      if (k) { const b = document.querySelector('#kp [data-k="' + k + '"]'); if (b && b.offsetParent) { e.preventDefault(); b.click(); b.classList.add('dhit'); setTimeout(() => b.classList.remove('dhit'), 120); } return; }
      if (e.key === 'Enter') { const sv = $('savebtn'); if (sv && !sv.disabled) { e.preventDefault(); sv.click(); } return; }
    }
    const busy = ($('sheet') && !$('sheet').hidden) || ($('dlg') && !$('dlg').hidden) || root.classList.contains('ddrawer') || !keys.hidden;
    if (e.key === '?') { keys.hidden = !keys.hidden; e.preventDefault(); return; }
    if (busy) return;
    const k = e.key.toLowerCase();
    const act = {
      n: () => $('addbtn') && $('addbtn').click(),
      1: () => clickTab('home'), 2: () => clickTab('budget'), 3: () => clickTab('savings'), 4: () => clickTab('history'), 5: openMe,
      '/': () => { clickTab('history'); setTimeout(() => $('hsearch') && $('hsearch').focus(), 60); },
      '[': () => $('mprev') && $('mprev').click(), ']': () => $('mnext') && $('mnext').click(),
      h: () => $('hidebal') && $('hidebal').click(),
      a: () => { const b = document.querySelector('header.top [id^=ai], header.top .aibtn, #aibtn'); b && b.click(); },
      l: () => { try { K().lock(); } catch (x) {} }
    }[k];
    if (act) { e.preventDefault(); act(); if ('1234'.includes(k)) scrollTo({ top: 0 }); }
  });

  function apply() { root.classList.toggle('desk', mq.matches); lockBits(); sync(); }
  mq.addEventListener ? mq.addEventListener('change', apply) : mq.addListener(apply);
  apply();
})();
