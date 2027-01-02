# Kibubu: developer handover

This brief lets any developer or AI assistant continue Kibubu without the original chat. It summarises how everything was designed and built. It is not a word-for-word transcript.

**Owner and developer:** Henry Kaguri (GitHub: HKaguri). **Users:** Henry and Essie.
**Live app:** https://hkaguri.github.io/kibubu/ (GitHub Pages, repository `HKaguri/kibubu`).
**Kit version:** matches the app version shown in Settings → About (see `APP_VERSION` in index.html).

---

## 1. Opening prompt for another AI

Copy and paste this, then attach or paste the files you want changed:

> You are continuing development of **Kibubu**, a family money app for Henry and Essie in Kenya (amounts in KES). It is an offline-first Progressive Web App on GitHub Pages, packaged as an Android APK with PWABuilder. It syncs through a Google Sheet with Google Apps Script (`Code.gs`) and feeds an Excel workbook ("CONSOLIDATED FAMILY BUDGET WORKBOOK", currently v11 live) that uses Power Query. Everything must stay **free** (no paid services, no card). Read HANDOVER.md first: it describes the architecture, data formats, release steps and conventions.
>
> Rules:
> 1. Never break the sync format or the Google Sheet columns.
> 2. Never drop the double-entry linked rows (ID + "L").
> 3. Bump `APP_VERSION` and `WHATS_NEW` in index.html and `VERSION` in sw.js on every release.
> 4. List exactly which files Henry must upload to GitHub, and say whether Code.gs needs pasting and redeploying.
> 5. Keep Henry-only (developer) features behind `S.owner`.
> 6. Explain changes in plain language for a non-programmer.

---

## 2. What Kibubu does (feature list as of version 19)

**Logging**
- Expense, Income, Savings and Transfer entries, made from a keypad.
- Categories come from the workbook.
- Optional note, narration (typed or dictated) and receipt photo (camera or gallery, kept on the phone only).

**Double entry**
- Every entry can name an account: "paid from", "received into", "moved from" or "to".
- Kibubu adds a linked Savings row that moves that account's balance.
- A transfer is Savings +X on the destination plus a linked −X on the source, so it is net zero.

**Phones and sign-in**
- Offline first: everything saves on the phone first, and an outbox syncs when online. Android background sync also sends entries while the app is closed.
- On first launch each phone asks "Whose phone is this?" (Henry or Essie), plus the family code if it is not in config.js.
- 4-digit PINs (default 2027), stored as SHA-256 with a salt. They sync between phones as `profile:<who>` settings.
- A recovery question, and a 5-attempt lockout.

**Locking**
- Locks after 5 minutes idle, when the app has been in the background for at least 15 seconds, or on Log out.
- Fingerprint unlock uses WebAuthn with the phone's own sensor. The credential ID is stored per phone and per person.

**Roles**
- Henry is the developer (`S.owner`). His PIN also opens Essie's profile with developer rights, and "Developer sign-in" appears on Essie's lock screen.
- Essie sees all history, but entries other people logged open read-only for her.

**Settings** (tap your photo) is a grid of tiles:
- Theme: 5 skins per user.
- Login screen: Rotate (KES 1 → 1,000) or a fixed design, with coin and note designs inspired by Kenyan money (not copies of Central Bank designs).
- Sounds and fingerprint.
- PIN & recovery, and hide balances (👁).
- Plan tools, the Excel download, check-ins and About.
- Developer: Family sync, PIN resets, uploading a workbook template, the developer kit, and setting up a phone for someone else.

**Home**
- Left to spend this month, the "Kibubu thinks" forecasts, Heads-up alerts, Plan tools, challenges, meals and Quick add.
- The 🐷 savings bubble shows all-time savings; tap an account to fix its balance.

**Plan tools**
- Recurring entries (monthly, every 2 months, weekly, yearly), bills and debts with payments, savings goals with deadlines, family challenges, and a monthly report shared through WhatsApp.

**Budget**
- Plan vs actual by category. Henry can change any month's budget, or the rest of the year; these sync as `budget:YYYY-MM`.
- Trends over the last 6 months.

**History**
- Search plus filters: account, period, amount.
- Tap an entry to edit it. Deleting needs a reason and removes both lines of a double entry.

**Other features**
- **M-Pesa SMS import:** paste the message, or Android Share → Kibubu. It reads the amount, date, party, code and fee, learns categories, logs the fee as "Transaction Charges", and blocks duplicates by M-Pesa code.
- **Assistant (✨):**
  - Voice and typed commands are parsed on the phone into a confirm card. Nothing is saved without a tap.
  - Built-in answers and forecasts.
  - Open-ended questions go to Gemini through Code.gs.
- **Sounds:** made with Web Audio in the app, plus a vibration (cha-ching, coin-out, whoosh, clink).
- **Excel download:** builds workbook v10 in the browser (JSZip plus `xlsxfill.js`), with all entries in Budget Tracking and Henry's budget changes in Budget Planning.

---

## 3. Architecture

```
Phone (PWA / APK) ──POST JSON──► Google Apps Script web app (Code.gs) ──► Google Sheet "Kibubu Sync"
   │  localStorage + Cache API                │ op:'ask' ──► Gemini API (free tier, key in Script Properties)
   │                                          │ GET ?format=csv&key= ──► Excel Power Query (workbook v11 live)
   └─ builds .xlsx offline (JSZip + xlsxfill.js + workbook.json template)
```

### Files (repository root = what GitHub Pages serves)

| File | Role |
|---|---|
| index.html | The whole app UI and core logic. Generated from `dev/index.src.html` by `dev/tools/build.py`, which injects `appdata.json` and `quotes.json`. |
| sync.js | Local database (LocalDB, same API style as Firestore), outbox sync with the Apps Script, settings sync, background-sync payload, update banner (service worker), dictation, downloads. |
| features.js | Kibubu 13+ features: SMS import, recurring entries, alerts, report, goals, debts, balance fix, receipts, History filters, trends, meals, challenges, shortcuts and share target. |
| shop.js | Shopping lists, the edge drawer (Shopping and Calculator) and list totals that feed the budget (window.KS). |
| calc.js | Calculators: the basic calculator plus the growth, retirement, simple interest, loan and goal planners (window.KC). |
| assistant.js | The ✨ assistant: command parser, built-in questions, forecasts, Gemini calls. |
| xlsxfill.js | Fills the workbook template: Tracking rows, cached Balance and Effective Date, table and range growth, Budget Planning changes. |
| workbook.json | The v10 workbook template as base64 or XML parts. |
| hist.json | The workbook's Budget Tracking rows before Kibubu (rows 9–1680) as [date, type, category, amount, details]. Shown read-only in History. |
| meals.json | Meal plan for January 2027, taken from the workbook's Meal Plan tab. |
| config.js | Built-in settings: `syncUrl` (Apps Script /exec URL) and `familyCode` (empty means each phone asks once). |
| sw.js | Service worker: offline cache, update banner, background sync and periodic sync. |
| manifest.webmanifest | Name, icons, shortcuts, share target and colours. Changes here need an APK rebuild. |
| Code.gs | Paste into Apps Script. Handles sync, settings, the CSV feed and the Gemini assistant. Redeploy a **New version** after pasting. |
| README.md | The user-facing setup guide and a per-version changelog. |
| HANDOVER.md | This file. |
| devkit.zip | The dev/ folder packed as one file (GitHub's uploader can't take folders). The app unpacks it into the developer kit. Not needed to run the app. |

### Inside index.html (main script)
- **Global state `S`:** `who`, `tab`, `month`, `txs`, `prof`, `set` (synced settings), `draft` (entry being edited), `owner` (getter: Henry, or developer access), `hideBal`.
- **Helpers:** `allTx()`, `agg(ym, type)` (workbook history plus Kibubu entries for a month), `planOf(ym, type)` (workbook plan plus Henry's changes), `savedBy(from, to)` (balance per account), `fmt` (masked when balances are hidden), `fmtRaw`, `dialog(html, fn)`, `toast`, `burst` (confetti), `sfx(kind)`.
- **Bridge:** `window.K` exposes these to features.js and assistant.js. `window.KF` is features and `window.KA` is the assistant. `KibubuDebug` is for tests.
- **`APP` data** (injected): `cats`, `plan` (by month, type and category from Budget Planning), `base` (workbook history aggregates), `baseCount`, `baseLast`, `quick`, `owners`.

---

## 4. Data formats

### Google Sheet "Kibubu Sync"

**Tab "Kibubu Entries"**, one row per entry, columns A–L:

`Date | Type | Category | Amount | Details | Logged by | Note | Narration | ID | Logged at | Updated at | Deleted`

- Type is Expenses, Income or Savings. A transfer is stored as Savings rows.
- Details = `note — narration · Name`.
- Deleted is `yes — reason (who)`. Rows are never physically removed.

**Tab "Kibubu Settings":** `Key | Value (JSON text) | Updated (ms) | By`. The newest change wins. Keys:

| Key | Holds |
|---|---|
| `budget:YYYY-MM` | `{Expenses:{cat:amt}, Income:{…}, Savings:{…}}`, Henry's changes |
| `photo:henry`, `photo:essie` | JPEG data URL, at most about 45 KB |
| `profile:henry`, `profile:essie` | PIN hash and salt, recovery question and answer hash |
| `theme:<who>` | kibubu, midnight, savanna, ocean or bloom (colour theme, Developer interface only) |
| `mode:<who>` | signature, dark, white, grey, blue or creme (works with every interface) |
| `notif:<who>` | {remind, partner} notification switches |
| `shopbuys:YYYY-MM:<who>` | Shopping purchases that month by that person, for progress and last price |
| `shop` | Shared shopping lists, used for the budget from `from` onward |
| `ui:<who>` | big5, aristo, minimal, office, chill or developer |
| `recurring` | `[{id,type,cat,amt,freq,start,acct,note,by,done:[dates],paused}]` |
| `debts` | `[{id,name,dir:'owe'|'owed',total,due,payments:[{d,amt,by}],by}]` |
| `goals` | `[{id,name,target,due:'YYYY-MM',acct,by}]` |
| `challenges` | `[{id,kind:'nospend'|'cap'|'save'|'streak',cat,days,amt,start,ym,by}]` |

### IDs and double entry
- An entry ID is base36 time plus random characters, all lowercase.
- A linked account row has ID = main ID + **"L"** (capital L), type Savings, category = the account, and amount ± the main amount.
- Linked rows are hidden in History and shown as "from/into <account>" on the main row.

### Security and notifications (Kibubu 24)
Script Properties:
- `SECURITY=on`
- `WA_HENRY`, `WAKEY_HENRY`, `EMAIL_HENRY` (and the same for Essie)
- `VAPID_D`, `VAPID_PUB` (created automatically)
- `Q_HENRY`, `Q_ESSIE` (overnight queues)

Ops:
- otp_send, otp_verify, otp_poll
- devices, approve, revoke (Henry only)
- push_key, push_sub, inbox, push_test

### Sync protocol (Code.gs `doPost`, Content-Type text/plain)

```
→ {key, changes:[{id,d,type,cat,amt,note,story,by,byName,details,at} | {id,del:true,reason}], settings:[{key,v,at,by}]}
← {ok:true, entries:[{id,d,type,cat,amt,note,story,by,at}], settings:[{key,v,at,by}], sheetUrl}
→ {key, op:'ask', mode:'chat'|'parse', question, context}   ← {ok, answer} | {ok:false, error:'nokey'|'ai'|'key', detail}
GET ?format=csv&key=CODE  →  Date,Type,Category,Amount,Details,Ref  (live rows, oldest first; Ref = k:<id>|<who>|<at>)
```

**The family code** is in Script Properties as `KEY` (set by `setup()`). The Gemini key is `GEMINI_KEY`. `GEMINI_MODEL` is optional (default `gemini-flash-latest`).

### Phone storage (localStorage unless stated otherwise)

| Key | Holds |
|---|---|
| `kdb:tx`, `kdb:profiles`, `kdb:settings`, `kdb:config` | Local database collections |
| `kibubu-cloud` | Sync state: url, code, synced signatures, delete reasons, last sync, errors |
| `kibubu-outbox` | Entries not yet written locally |
| `kibubu-phone` | The phone's owner |
| `kibubu-lockskin`, `kibubu-lockrot` | Login screen choice and rotation position |
| `kibubu-sound` | Sounds on or off |
| `kibubu-hide-<who>` | Hide balances |
| `kibubu-bio-<who>` | Fingerprint credential ID |
| `kibubu-acct-<who>-<type>` | Last account used |
| `kibubu-smscat` | SMS party → category learned |
| `kibubu-rcids` | IDs of entries with a receipt |
| `kibubu-chseen` | Challenges already celebrated |
| `kibubu-seen-<who>` | "What's new" version seen |

**Cache API:** `kibubu-<version>` (app shell), `kibubu-user` (uploaded template and background-sync `_pending`), `kibubu-receipts`, `kibubu-fonts`.

---

## 5. The Excel workbook

The file name is "CONSOLIDATED FAMILY BUDGET WORKBOOK". It started from a Budget Planner template, and v11 live is current.

**Tabs:**
- Budget Settings, Dropdown Data, Budget Calculations, Budget Planning, Budget Tracking, Budget Dashboard;
- Essie's Budget, Henry's Budget, Budget Breakdowns, Meal Plan, Savings, Things to figure out;
- Kibubu Live (v11).

**Budget Tracking:**
- Table `Tracking` C8:J3680 with columns `Date, Type, Category, Amount, Details, Balance, Effective Date, Ref` (Ref, column J, is hidden).
- History runs to row 1680.
- v11 rows 1681–3680 are **live rows**: `N/T(INDEX('Kibubu Live'!$X:$X, ROW()-ROW($C$1681)+2))`. Empty ones are zero and display blank.
- Manual rows must be inserted **above** row 1681.

**Kibubu Live:** the Power Query loads the CSV feed into A1. Settings are in I4 (address) and I5 (code), and I7 builds the M query text.

**Budget Planning:**
- Labels are in column C.
- Sections are Income (header row then categories), Expenses and Savings, each ending at a "Total" row.
- Month column = E + 14×(year − 2026) + (month − 1). For example, 2027 is S..AD.
- Rows: Rent = Henry's Budget C8, Water = C9, Supermarket = Henry J43 + Essie L31, Gas comes from Essie's GAS REFILL box (paid every 2 months).

**Personal tabs:**
- Henry's Budget: C3 = salary from Planning, C5 = savings, C14 = J43, C20 subtotal, C22 net.
- Essie's Budget: C3, C5, gas box C25 and C26, C18 per-month gas, C19 = L31 personal items, C20 subtotal, C22 net.
- "LASTS (MONTHS)" columns spread multi-month items.

**Savings tab:** targets are SUMPRODUCT over the Planning savings rows by account owner (E70:E80).

**Editing rules:**
- Edit the workbook **as raw XML**, never by re-saving with openpyxl, to keep charts, form controls, the data model and extensions.
- Set `fullCalcOnLoad="1"` and drop calcChain.xml.
- Write cached values (`inject_values.py`) so phone viewers show numbers.
- Verify with a LibreOffice recalculation.

---

## 6. How to release an update

1. Edit `dev/index.src.html` (or `features.js`, `assistant.js` or `sync.js`).
2. In index.src.html, raise `APP_VERSION` by 1, rewrite `WHATS_NEW` (shown once to each user and in About) and set `APP_RELEASED`.
3. In sw.js, raise `VERSION` (for example `kibubu-20.0`). Without this, phones won't see the update.
4. Run `python3 dev/tools/build.py`, which writes `dist/index.html` with the data injected. Without the tool, replace `/*APPDATA*/null` and `/*QUOTES*/null` in index.src.html with the contents of appdata.json and quotes.json.
5. Upload the changed files to GitHub with **Add file → Upload files → Commit**.
6. If **Code.gs** changed: paste it into Apps Script, Save, then **Deploy → Manage deployments → ✏️ → New version → Deploy**. The URL stays the same.
7. If **manifest.webmanifest** or the icons changed (shortcuts, share target, colours): rebuild the APK on pwabuilder.com with **the same signing key** (from the first PWABuilder zip) and install it over the old one.
8. On the phones, open Kibubu and tap **Update** on the banner.

**Testing used during development:**
- Playwright with headless Chrome against `python -m http.server`.
- The Apps Script is faked with `page.route`.
- WebAuthn uses a CDP virtual authenticator.
- Background sync is triggered with CDP `ServiceWorker.dispatchSyncEvent`.
- Sounds are rendered with OfflineAudioContext.
- Workbooks are checked with a LibreOffice recalculation, plus openpyxl in read-only mode.

---

## 7. Decisions and constraints to respect
- **Free only:** GitHub Pages, Google Sheets and Apps Script, PWABuilder, and the Gemini free tier. Henry rejected Azure and OneDrive because they cost money.
- **config.js is public.** Keep `familyCode` empty unless Henry accepts that risk. Never put the Gemini key in the app: it stays in Script Properties.
- **No copies of banknote or coin artwork,** only inspired designs.
- **Information flows one way:** Kibubu → sheet → workbook. Rows typed in Excel never reach the app.
- **Receipts stay on the phone** that took them, so the sheet stays light.
- **The assistant never saves without the user's tap.**
- **Clearing app data** restores everything from the sheet. Only unsynced offline entries can be lost.

## 8. dev/ folder (tools)
- `dev/index.src.html`: the app source before data injection.
- `dev/appdata.json`, `dev/quotes.json`: the data injected at build time.
- `dev/tools/build.py`: builds dist/. The paths inside point to the original workspace (`/home/claude/...`), so adjust them.
- `dev/workbook-scripts/`: the Python tools that produced workbook versions 8–11 by editing the XML:
  - `update_v8.py`, `update_v9.py`, `update_v10.py`, `make_v11.py`;
  - `inject_values.py`, `xl.py`, `xmlcell.py`, `theme.py`;
  - `build_breakdowns5.py`, `build_savings2.py`, `build_meal3.py`, `meal_insights.py`, `build_personal.py`, `build_charts2.py`.

  They expect an unzipped workbook folder and also contain old absolute paths. Read them as a reference for which cells and formulas changed.

## 9. Version history (short)
1–4 (claude.ai artifact): PIN app, workbook download, offline outbox.
5–6: standalone PWA, GitHub Pages and APK, then the free Google Sheet sync.
6.1: background sync.
8: budgets editable by Henry, photo frame, About, screen-off lock, photo opens Me.
9: Log out.
10: double entry, delete with reason.
11: one owner per phone, synced PINs, developer access, read-only entries.
12: fingerprint, themes, account highlight, savings bubble.
13: SMS import, recurring entries, alerts, report, goals, debts, transfers, balance fix, receipts, filters, shortcuts, trends, meals, challenges.
14–16: receipt camera, Kenyan money login screens (KES 1–1,000, including the 40), rotation.
17: sounds.
18: assistant (built-in plus Gemini).
19: Settings grid, hide balances, screens that never scroll, built-in sync config, restore after a data clear.
20: developer kit download (Henry only, PIN locked).
28.3: field mode (`drawField`). Picks gain `cart` and `got`, and the carried cash is in localStorage `kibubu-shopcarry`. Budget left = planOf − agg − cart for each category. Finish logs `picks(true)` and keeps items not bought.
28.2: partial and bulk buying. Picks are {q,p} in localStorage `kibubu-shoppick2`. Purchases are stored per month and per person in the setting `shopbuys:YYYY-MM:<who>` = {itemId:[{q,p,d,t}]} and merged for progress and the last price paid. The plan is unaffected.
28.1: items have an owner `w` (henry/essie; defaults super→henry, others→essie). Picks are made across lists (localStorage `kibubu-shoptick-<list>`). The PDF is hand-written (Helvetica, WinAnsi, A4) in `makePdf`, and the log makes one entry per (category, owner).
28: shop.js (window.KS).
   - Shared setting `shop` = {lists:{super,soko,essie,meds}, from:'YYYY-MM', note, by}.
   - From `from` onward, `planOf()` replaces Supermarket, Soko and Medication with the list totals; items with `m` (months it lasts) count per month.
   - The edge drawer is `#edgetab`/`#edgepanel`.
   - Code.gs `notifyShop_` pushes to the partner; night changes queue in `QS_<WHO>`.
27: back navigation (history.pushState trap and `stepBack()`, with `tabTrail`) and History from allTx plus the workbook rows in hist.json (`loadWB`, rows `t.wb`, read-only), filtered to the header month by default (HF.per 'month').
26: calc.js (window.KC).
   - Basic calculator: a parser with no eval; `a ± b%` works as on a phone.
   - Models: grow, simple, retire (growing annuity in real terms, with binary search for the saving needed), loan (reducing or flat, with true yearly cost), goal.
   - Setting: `calc:<who>`.
25: automatic M-Pesa (`smsIn_`, the `Kibubu SMS Inbox` sheet, the token `SMSTOK_<WHO>`, `?op=sms&t=`), weekly backups (`kibubuBackup`/`setupBackups`), health (`op:health`), the 1st-of-month balance check, and learned note/party → category and account (localStorage `kibubu-notecat` and `kibubu-smscat`).
24: phone verification and push notifications.
   - Verification: `security_`, `deviceOf_` and the `Kibubu Devices` sheet. Codes go by CallMeBot WhatsApp, with Gmail as the fallback, or Henry approves the phone. Every request carries a `dev` token once SECURITY=on.
   - Push: Web Push with VAPID; the ES256 signer is in pure Apps Script (`EC_`). Pushes carry no payload; the service worker fetches `op:inbox`.
   - Hourly trigger: `kibubuHourly`, 7am–9pm Nairobi time. Partner alerts come from `notifyPartner_`; night entries queue in `Q_<WHO>`.
   - Preferences: the setting `notif:<who>`.
   - New files: badge-96.png and notif-*.jpg.
23: Budget tab animation and details.
   - Bars use `--w`/`--i` and the `budgrow` keyframes; `countUp()` animates the percentages.
   - `S.budOpen` holds the open line, which opens with a view transition named `budpc`.
   - The hide-balances button shows the EYE_OPEN or EYE_SHUT icon.
   - The piggy shows in every interface.
22: interfaces redesigned (line icons, no emoji) and the 5 themes from `mode:<who>` (dark, white, grey, blue, creme or signature).
   - The CSS uses `html[data-mode]` and `html[data-tone]`.
   - The old `theme:<who>` values map across automatically.
21: 6 interfaces (setting `ui:<who>`: big5, aristo, minimal, office, chill, developer).
   - Code: CSS in `<style id="uicss">`, keyed on `html[data-ui]`.
   - Logic: UIS, UI_TABS, UI_TITLES, uiGreet and applySkin in index.src.html.
   - Fonts load from Google Fonts on demand.
   - Shared styling variables: --fh, --fb, --hot, --dark, --dark-ink, --on-acc.
   - The entry screen is a bottom sheet with a fixed keypad row height.

Workbook: v8 (Things to figure out), v9 (gas and Sokoni fixes), v10 (Ref column), v11 live (Power Query).

## Kibubu 28.4
- Shopping is split into **Shop** (tick, buy, pay) and **Budget items** (the budgeted list, marked BUDGETED in red).
- Every budget change is confirmed on its own: change name / quantity / price, move owner, add, remove. New items must name whose budget (Henry or Essie). The other person is notified through the existing `shop` setting (notifyShop_).
- Field mode: each list has its own Pay button (Pay Sokoni, Pay Supermarket...) plus Pay all. Every item paid becomes its own tracker line (note: `Item × qty @ price`).
- No change to Code.gs.

## Kibubu 28.5
- The account side of a double entry now carries the expense note: `Paid: <category> · <note>` (linkRow in index.src.html). Older entries keep their old note until edited.

## Kibubu 28.6
- Search bar in the Shopping panel (`#sh-q`, suggestions `#sh-sug`) across all four lists. Shop mode: picking ticks the item for today. Budget items mode: picking opens the editor. Last suggestion adds the typed text as a new budgeted item (still goes through the Are you sure check).

## Kibubu 28.7
- Shopping payments are logged grouped again: one Expenses entry per (category, budget owner) with every item in the note (`Item × q @ p, ...`), plus the linked account row `Paid: <cat> · <items>`. Per-item purchase progress (shopbuys) is unchanged.

## Kibubu 28.8
- Entry sheet search (`#es-q`, `#es-sug`, `ES` in index.src.html): categories of every type, accounts (sets Paid from), transfers, and up to 4 matching past entries (fills type, category, details, account, keeps your amount).
- Background blur: `.scrim` uses backdrop-filter; `html.sheeting` hides the piggy bubble and shopping edge tab and blurs the tab bar while the sheet is open.

## Kibubu 28.9
- Side tab now has Shopping, Calculator and M-Pesa. M-Pesa opens the on-hold queue (`KF.smsReview`) with Approve / Delete per message and Delete all (confirmed). Badge count from `KF.mqCount`; the side tab shows a red dot when messages wait.
- A web app cannot read SMS itself (Android does not allow it); messages still arrive through an SMS forwarder (MacroDroid or similar) posting to `?op=sms&t=TOKEN`.

## Kibubu 28.9b (Code.gs only)
- `?op=sms&t=TOKEN` now also accepts JSON bodies (`text`, `message`, `body` or `msg` field) so free forwarders like SMS to URL Forwarder work with their default template. Plain-text posts (MacroDroid) still work.

## Kibubu 29.0
- Side tab (`#edgetab.dot`) blinks red with the waiting count while M-Pesa messages are on hold; one short vibration when the count goes up. Stops when the queue is empty.

## Kibubu 29.1
- Side-tab M-Pesa alert is now driven by JavaScript (class `lit` toggled every 333 ms, about 90 flashes a minute) so it works even when the phone turns off animations. Checked every 4 s.
- 2.5 s vibration per new message id (`kibubu-mq-buzzed`); if Chrome blocks it (no recent tap), it fires on the next tap. M-Pesa push notifications ask for a 2.5 s vibration and stay until tapped.
- `KS.testAlert()` and a Test the alert button in the empty M-Pesa dialog.

## Kibubu 29.2
- Share target (manifest `share_target`, GET `?text=`) handled in `KF.onUnlock`: parses the shared M-Pesa SMS and opens a filled entry, offline too. If the M-Pesa code is already logged it shows Already logged instead.
- Blink/buzz now counts only parsed, not-yet-logged messages (`KF.mqIds`), so a forwarded copy of something already logged by sharing never alerts.
- The share option appears in Android's Share menu for the installed app; a PWABuilder APK picks it up from the manifest when it is (re)built.

## Kibubu 29.3
- `KF.intake(text)`: one path for shared and pasted M-Pesa SMS. Order: already approved (code in an entry) → already parked (code in the queue) → previously deleted (code in setting `mqdel:<who>`, Approve or Delete) → Approve now / Park for later.
- Parked items live on the phone in localStorage `kibubu-mq-local` (ids start with L) and join the forwarded queue (`mq()`), so they blink and buzz. `markMq` marks either kind.
- Deleting from M-Pesa on hold records the code in `mqdel:<who>`; a forwarded copy of a deleted code is skipped quietly. Duplicate codes in the queue collapse to one.

## Kibubu 29.4
- Shared text is captured as soon as features.js loads (and on pageshow) into localStorage `kibubu-share-pending`, the URL is cleaned, and the lock screen shows a Message received banner. After unlock it waits for any other dialog (What's new) to close, then runs `intake`. Errors show a dialog instead of failing silently.
- APK 29.3 (versionCode 2) adds the Android SEND text/plain intent and `METADATA_SHARE_TARGET`; bars are #111111.

## Kibubu 29.5
- `KF.splitMpesa` cuts shared or pasted text at each `<10-char code> Confirmed`. `KF.intakeMany` parks every new message at once (one buzz), skips already approved and already parked, lists previously deleted with Park deleted ones too / Keep deleted. One message falls back to `intake`.
- APK 29.4 (versionCode 3): share target JSON must be stored with escaped quotes (`\"`) in res/values/strings.xml or Android strips them and sharing silently fails.

## Kibubu 29.6
- `KF.importDialog`: Import several (M-Pesa dialog). Paste many or load a file: SMS Backup & Restore XML (`<sms address body>`, keeps MPESA sender or Confirmed+Ksh bodies), JSON arrays, or plain text. Date filter `from`. Runs `intakeMany(text, {bulk:true, from})`; long lists show the first 15 per section.

## Kibubu 29.7
- Bug fixed: sw.js install used `cache.addAll(SHELL)`, which may take files from the browser HTTP cache (GitHub Pages sends max-age=600), so a new service worker could store the previous version's index.html/features.js and the app stayed old. Now every shell file is fetched with `cache: 'reload'`.
- Self-heal in sync.js: the page asks the service worker its VERSION; if it is newer than APP_VERSION it asks the worker to refetch the shell and reloads once (guarded per session).
- `Updates.init` also checks for an update right after registering.

## Kibubu 29.8
- `parseBank`: bank app SMS `MPESA transfer of KES x to NAME-2547… at dd-mm-yyyy hh:mm AM … MPESA Ref:CODE`. Recipient matched to a family member via `ALIAS` (Essie = ESTHER/NDUUME) → Transfer from the bank account (Yea) to that person's M-Pesa; anyone else → Expense paid from Yea.
- M-Pesa `received … from CO-OP BANK/…BANK` is now a Transfer bank → my M-Pesa (`how: 'From bank'`).
- `groupHour`: items with the same `grp` key (bank>person) whose time is within 60 minutes of the group's first message are merged into one queue item (sum, count, all codes in the note, time span). Approve/Delete act on every message in the group.
- Code.gs: `smsIn_` also accepts the bank format (KES, MPESA Ref). Needs a redeploy. The forwarder needs a rule for the bank's sender name.

## Kibubu 29.9
- One transfer to yourself sends two SMS (bank: MPESA transfer … to HENRY; M-Pesa: received … from CO-OP BANK). Same M-Pesa code → the second is a duplicate. If the codes ever differ, a bank SMS to me is paired with an M-Pesa From bank SMS of the same amount within 10 minutes and dropped.
- Essie's M-Pesa copy of a Yea transfer Henry already logged is caught by its code (entries are shared).

## Kibubu 30.0
- Approved groupable transfers are remembered in setting `mqgrp:<who>` ({entryId: {grp, t0, t1, n}}). A new queue item with the same `grp` whose time is within 60 minutes of that entry's first transfer is marked `mergeInto`; Approve opens the earlier entry in the edit sheet with amount + new amount and the note `N × … · M-Pesa code1, code2…`, and Save changes marks the SMS as logged. Only the entry's author (or Henry) can merge; otherwise it logs separately.

## Kibubu 30.1
- M-Pesa notification: one notification with tag `kibubu-mpesa`, requireInteraction, not closed on tap. Server pushes it when an SMS arrives (with the waiting count) and re-posts it quietly every hour while anything waits (7am–9pm). The app (`KF.mqNotif`, called with the side-tab badge) updates it when the queue changes and closes it when the queue is empty, including messages parked on the phone.
- Update notification: the hourly job fetches `SITE_URL` sw.js (default https://hkaguri.github.io/kibubu/), and when VERSION changes it pushes `kind: update` to both phones. Script Property `APP_VER` stores the last seen version.
- Code.gs changed: redeploy. The first hourly run after redeploy only records the version.

## Kibubu 30.2
- No quiet hours for alerts: M-Pesa arrivals, the hourly M-Pesa still-waiting re-post, partner entries, shopping changes and update notices go out at any hour. Only the routine reminders (7am morning, hourly nudge, 8pm wrap-up) keep to 7am–9pm via `inW` in kibubuHourly. Old night queues (Q_, QS_) are still flushed if present.

## Kibubu 31.0 — Money plan (new file money.js, window.KM)
- Side tab › Money plan: Bills, Goals, Fuliza, Report. Shared settings: `bills`, `goals`, `fuliza:<who>`.
- Bills: {name, cat, amt, due, days[], match[], who}. A payment counts for a bill from 15 days before its due date to 15 days after (so rent paid on the 28th counts for the 5th). Reminders (Code.gs `moneyHourly_`, 9am on the listed days) stop once paid in full and show the balance after a part payment. M-Pesa payments whose text contains a bill's match words are filed under its category (`KM.billCatFor` in guessCat). Henry's phone saves the default bills once after its first sync.
- Overspend: `KM.checkBudget` every 20 s: 80% and 100% (and over) per budget line; bill lines only when over. The first look each month on a phone learns quietly. Sends op `alert` (server dedupes by key AL_…, pushes to both).
- Forwarder watch: smsIn_ stores SMSLAST_<WHO>; at 10am, 2+ days of silence sends a warning.
- Fuliza: `KM.parseFuliza` (draw: amount, access fee, outstanding, due; repay: fully/partially, limit). Draws and repayments update `fuliza:<who>`; only the access fee becomes an M-Pesa on hold item (category Fuliza <Name>). 9am reminder when due within 3 days.
- Monthly report: Report tab (budget vs actual, biggest spends, over budget, bills, goals, Fuliza fees) with a hand-made one-page PDF; the server sends 'Your <Month> in one page' at 8am on the 1st.
- Code.gs changed (op alert, moneyHourly_, setting_, SMSLAST_): redeploy.

## Kibubu 31.1
- Report tab is now `KM.analyse(periodOf(kind, ref))` for day / week (Mon–Sun) / month / year / all (from the first workbook row, 26 Apr 2026). Rows = hist.json (workbook) + Kibubu entries; budget is pro-rated by day from planOf. Sections: headline, insights, donut by category, trend columns (daily for week/month, monthly income vs spending for year/all), budget vs actual, biggest changes vs the previous period, day of week, largest spends, all transactions (first 100 on screen, all in the PDF), who logged, income, bills, goals, Fuliza fees.
- `analysisPdf` draws a multi-page A4 PDF with a pie and bar charts by hand.

## Kibubu 31.2
- Report redesign (money.js `analysisHtml`/`analysisPdf`): dark hero card with budget ring and change chip, KPI tiles, Kibubu score (budget pace 40 + income kept 30 + savings 15 + lines not over 15), top 4 highlights, watch list (lines projected over budget), forecast, SVG line chart (cumulative spending vs budget pace for week/month; income/spending/budget by month for year/all), donut, bullet bars, habits (fixed/needs/wants split, weekday heat strip, stats), average month. PDF follows the same look.
- All pop-ups (#dlg) open over a blurred background.
- `html,body{overscroll-behavior-y:none}` turns off Chrome's pull-to-refresh, which reloaded the page and locked the app.
- Motion: main tabs use `goMorph` (View Transitions, directional slide + blur, active tab glides); Money plan tabs and report periods use `morph`; report charts draw in (line paths, donut, rings, bars, weekday tiles) and the hero number counts up. All off with reduced-motion.
- Report: the all-transactions list is removed (screen and PDF). New `deep` block in `analyse`: fixed (bill categories) / everyday needs / wants (WANT regex on category names), top-3 share, median spend, spend-size bands, most frequent lines, savings rate (pots ÷ income), and for year/all the average month, months with a surplus, months over budget and how much spending swings. Extra insights about wants and small spends.

## Kibubu 32.0 — app manners
- No text selection, long-press menus, image dragging, tap highlight, pinch/double-tap zoom, scrollbars, translate prompt, phone/date auto-detection or autofill pop-ups (inputs still selectable). Buttons scale in on press with a 7 ms vibration (`localStorage kibubu-haptics = 'off'` disables it). theme-color #111111.
- APK 32.0 (versionCode 4): dark splash (#111111) and four launcher shortcuts (New expense, New income, M-Pesa on hold, Shopping) in res/xml/shortcuts.xml with vector icons.

## Kibubu 33.0
- Code.gs `ask_`: tries GEMINI_MODEL, then gemini-2.5-flash, gemini-flash-lite-latest, gemini-2.0-flash. Busy answers (429, 5xx, 'high demand', 'overloaded') wait 0.7–1.7 s and move on; 404 skips a missing model; other errors stop. Returns error 'busy' when every model is busy.
- assistant.js `coach()`: when Gemini fails on a money question, answers from KM.analyse (pay yourself first with 10% of average income, wants share, small spends, biggest flexible line, this month's watch list, months over budget, Fuliza fees, goals).

## Kibubu 34.0 — goal reminders
- One goal format (setting `goals`): {id, name, target, due 'YYYY-MM', acct ('' = all savings together), by: creator, who: henry|essie|both}. Plan › Goals opens Money plan › Goals. Henry sees all goals, Essie sees hers and shared ones.
- The app writes `goalsnap` {goalId: {cur, at}} (progress, from balances) at most once a minute when it changes.
- Code.gs `goalHourly_` at 9, 12, 15, 18, 21 h: one notification per goal to its owner(s) (tag per goal, so it replaces the previous one). `goalNote_` builds title + opener + body (+ flavour by goal type) from 20 titles, 20 bodies, 5 shared-goal bodies, 4 openers per time of day and type flavours, using live numbers (left, per day/week/month, days, months, next milestone). Counter GN_<goal>_<who> walks the combinations; GH_ keeps the last 120 texts and any repeat is skipped. A reached goal is celebrated once (GDONE_<id>) and then goes quiet.
- Code.gs changed: redeploy.

## 35.0
- Budget changes are confirmed first. `editBudget(cat, pre)` validates, then shows "Change this budget?" (from → to, difference, months, workbook plan kept, line shows as adjusted) or "Add a new budget?". **Go back** reopens the editor with the typed values. **Back to workbook plan** also asks first.
- New budgets (category not in the workbook plan for that month and not budgeted before) are recorded in setting `budnew` `{"Type|Cat": {at, amt}}`. For 30 days the line has the class `bnew` and a pulsing **New** tag. After that the tag goes, and if the amount later differs from `amt` the line shows **adjusted**. New categories still reach Budget Planning in the Excel download (xlsxfill `applyPlan` fills a spare "Enter … Category" row).
- An open budget line closes when tapped anywhere except its buttons.
- `KDock.attach(el, name, {after, onStart, h})` in index makes the savings bubble (`savings`) and the side tab (`edge`, attached in shop.js) movable. To move: hold for 380 ms or drag vertically by 12 px or more. Drop on either half of the screen to dock to that edge (class `dock-l` for left). The position is saved in localStorage `kibubu-dock-<name>` as `{side, y}` (y is a fraction of the screen height), so logging out keeps it. `placeSvPanel` and `placeEdge` open their panels beside the dock. On the left side, swiping right opens the side panel.

## 35.1
- Each shopping purchase (`shopbuys:<month>:<who>`) now stores the id of its tracker entry (`x`). `KS.sweepBuys()` runs every 30 s and a few seconds after any delete, and removes from this phone's own record any purchase whose entry no longer exists. Purchases without `x` (from before 35.1) are matched to live Expenses entries by date and `Item × q @ p` in the note, counting duplicates. It only runs after a sync in the last 15 minutes with nothing waiting, and skips purchases younger than 2 minutes.
- Back trap: `armBack` keeps up to 3 `{kb:n}` history entries. Each is pushed only while there is user activation (on click or keydown), because Chrome skips entries a page adds without a tap. That was why a back swipe sometimes left Kibubu without asking to log out. `popstate` no longer re-arms. `lockApp` unwinds the traps, so back on the lock screen closes Kibubu as before.

## 35.2 (includes 35.1)
- **Entries:** editing a saved entry runs `txChanges(old, D, amt)` and shows "Save changes to this entry?" with a from → to table first (`S.editOk` lets the second click through). If nothing changed, the sheet just closes. The delete dialog says "Are you sure?" and lists what updates.
- **Goals screen** (money.js `goalsHtml`):
  - Hero summary, then one card per goal: icon by name (`GICON`), animated SVG ring, saved and to-go amounts, days left, milestones 25/50/75/100 (`MS`), a line by stage (`GLINES`, 6 stages, rotated by the localStorage counter `kibubu-goalview` so it changes on every look) plus a flavour line (`GFLAV`).
  - Pace per day, week and month; the next milestone; ahead or behind when the goal has `start`.
  - Confetti and a toast once per milestone per phone (`kibubu-goalms`; the first look only records where the goal is).
  - Editing is through the card's Edit button. New goals get `start` = today.
- **Goal warnings:** saving changes shows `goalChanges(o, v)`, then the progress now vs after the change. Saying yes resets `start` and the milestone memory. Deleting says what is lost: the money stays in the accounts, except a hand-recorded amount.
- **Report scroll:** the report body is wrapped in `.rpwrap` with a sticky `.rpsticky` (period, spent, score, and a rainbow progress line).
  - With CSS scroll-driven animations: the hero tilts and fades as you scroll, cards rise from a blurred 3D tilt into place and tilt away at the top, and charts draw as they come into view.
  - Without them, an IntersectionObserver adds `.rpvis`.
  - Coloured light spots sit in the background (background-attachment: local).
- **Home card "money tank":** `.htank` waves at a height set by `--left` (share of the budget left), with gold coins rising. Over budget (`.hero.dry`) the tank runs low and it rains. Tapping the card drops a coin with a splash and a light buzz.
- **Tab transitions:** `nav.tabs`, `#svbub` and `#edgetab` get their own view-transition names with no animation, so the sliding page is no longer drawn over them. The old page fades in .16 s and the new one comes in after it, so the two pages no longer show through each other.
- Animation polish (35.2): the goals hero shows concentric rings, one per goal, instead of an emoji. Confetti is fewer, finer pieces in the goal's own colour plus gold. The tank shows soft light bubbles, with no coins or rain; over budget it runs low and calm. The scroll progress line uses the accent colour. Report scroll tilts are gentler (perspective 1200, 12°). The home number rolls to its new value (`heroCount`, ease-out 900 ms). Easing everywhere is cubic-bezier(.22,1,.36,1).

## 35.3
- M-Pesa transaction cost: `applySms` keeps `smsFee` on the draft (merged transfers now carry it too). `drawFee()` in index shows a "+ KES x transaction cost" row under the account, which can be dismissed with ✕. After saving, `KF.afterSave` logs a second Expenses entry (`KF.feeCat()` = Transaction Charges) from the same account, with the note "Transaction cost · <main note>". So the account goes down twice, once for the amount and once for the fee. The save toast names both amounts and the total taken from the account.

## 35.4
- **Report bills:** when the report month contains today, each bill shows the cycle being paid now (`billStatus(b, today)`). A payment on the 24th therefore counts for the next due date. Rows show Paid / Part paid / Not paid, a bar, "x paid · y left of z" and the due date. The PDF says the same.
- **Rent + Water as one bill:** `KM.rentWater()` finds the Rent and Water bills, and is on unless the Rent bill has `with: ''`. The Rent bill form has a "Paid together with Water" tick box. `KM.splitFor(cat, amt, d)`: a Rent payment fills what rent still needs this cycle (Rent bill amount minus what is already paid), and the rest is Water. `drawSplit()` shows the split in the entry sheet (✕ sets `noSplit`). On save the main entry becomes the rent part (or Water if rent is already paid), and a second Water entry ("Water (paid with rent)") comes from the same account.
- **Notifications:** `pushTo_` sends Urgency high for everything except routine nudges (reminder, morning, evening) and quiet re-posts. That way Android delivers at once with Kibubu closed; normal urgency is held back while the phone is idle. Text comes from `FUN_` pools through `fun_(kind, vars, extra)`. `funPick_` walks a shuffled bag per pool (property `FB_<pool>`), so a line only repeats after the whole pool is used, and titles and bodies are drawn separately. Kinds covered: M-Pesa paid, received, cash, M-Shwari, bank; still waiting; partner spent, received, saved, many; while away; shopping; morning; evening; nudges; bills (new and part-paid); Fuliza; forwarder quiet; monthly report; update; goal fully funded. Every other goal reminder is a teaser (`tease`/`teaseB` in `goalNote_`) that holds back the number so you want to open it. Budget alerts (money.js `checkBudget`) use rotating titles.
- **Back gesture:** traps are re-armed on click, keydown, pointerup and touchend. Back steps use `goMorph(tab, true)`, so they glide like tab changes, and skip the animation when the phone already animated the swipe (`PopStateEvent.hasUAVisualTransition`). `html,body{overscroll-behavior:none}` turns off the browser's sideways swipe navigation and bounce.

## 35.5
- The workbook history (hist.json) ends on 25 Sep 2026 and Kibubu starts on 21 Dec 2026, so October and November have no entries. The report now:
  - counts bills from workbook history plus Kibubu (`billStatus(b, ref, rows)`)
  - shows a bill as **No record** (with a "record the payment" link that opens a pre-filled entry) when nothing at all was logged within 7 days of its due date
  - replaces the whole analysis with an honest empty state (`emptyPeriod`, `gapAround`) for a period with no entries. From tracking start (26 Apr 2026) onward, that state offers **Record <Month>’s bills** (`backfill`): bills to tick, editable amounts, dated on their due dates, from an account or "No account".

## 35.6
- Savings panel: `#svscrim` (blur 14 px) sits behind `#svpanel`, with a MutationObserver keeping the two in step. Tapping the blur closes the panel.
- Notification pictures: `timeImg()` in sw.js. The sunrise card ("Good morning") shows 5–11, the clock card 11–17 and the night card 17–5. The morning and evening kinds keep their own pictures, and partner entries use the family card.
- No more stand-in notifications: `fetchInbox()` retries 3 times (15 s timeout, 1.5 s and 4 s waits). When the inbox is empty because a parallel push already showed the items, nothing extra is shown. A neutral "Kibubu has news for you" appears only if the inbox could not be reached and nothing is on screen.
- `kibubuHourly` gathers every notification of a run in `PUSHQ_` and sends one push per person at the end (the inbox keeps 8). One push now carries everything.
- Sound: web notifications use the sound of the app's notification channel, which can't be set from the page. "Kibubu chime.ogg" (1.25 s, soft three-note kalimba, peak about −4.4 dB) is provided for the user to choose in Android › Apps › Kibubu › Notifications › Sound.

## 35.7
- Landlord's bill SMS ("Dear … Your Rent Of KSHS. 14050 …"): `KM.parseRentBill`. When pasted or shared, `intake` shows "Rent bill: KES x" with Rent (fixed, from the Rent bill) + Water (the rest). "Use these amounts" sets the Water bill's amount and the setting `rentbill`.
- When forwarded, Code.gs `smsIn_` recognises the message before the M-Pesa check and calls `rentBill_(who, total)`. That updates `bills` (Water amount) and `rentbill` through `settings_` (by 'server'), then pushes a bill notification to whoever pays rent.
- Rent is paid to the Bank of Baroda paybill ("sent to B O B KENYA for account 95840100002681"). The default Rent bill matches it, and Henry's phone adds the match words to the saved Rent bill once. The payment is then filed as Rent, split into Rent + Water (`splitFor`), with the transaction cost as its own expense.

## 35.8
- High-water check: `WATER_HIGH` = 2,500. `usualWater()` is the Water bill amount if it is ≤ 2,500, else the median of past water payments, else 1,050. `splitFor` and `rentBillSplit` return `high` and `usual`.
  - Entry sheet: the split row turns amber, and Log it asks "Water looks high". **All water** keeps the split. **Count the extra as Rent** logs Water at the usual amount and the rest as Rent, with the note "includes extra on the bill".
  - Landlord bill SMS: the same question appears before the month's amounts are set (`applyRentBill(total, extraAsRent)`).
  - Code.gs `rentBill_`: a forwarded bill with high water does not change the amounts. It sends a "check it" notification instead.
- Wifi is paid to "Direct Pay Limited", account ATL1629137346. The default Wifi bill matches it, and Henry's phone adds missing match words once to the saved bills (`ADD` map for rent, wifi and kplc).

## 35.9 Pay with M-Pesa
- No API can send money from a personal M-Pesa, so Kibubu handles everything around the payment. In features.js:
  - `payNow(pre)` is the sheet: purpose Fare / Soko / Shop / Other (category), amount, and payee (saved list `payees:<who>`, synced; types till, paybill (+ account), Pochi la Biashara, phone).
  - It copies the number, saves a pay intent (localStorage `kibubu-payintents`, kept 2 h) and opens the M-PESA app (`intent://…package=com.safaricom.mpesa.lifestyle`, falling back to the Play Store), the SIM toolkit (`com.android.stk`; this varies by phone) or `tel:*334#`.
- `intentFor(p)` matches an outgoing SMS on the same amount, from 10 minutes before the intent up to 2 hours after. `fileIntent` logs it straight away: the expense from the M-Pesa account, the transaction cost as its own expense, the queue item marked approved, and the payee learned for next time.
  - Matching happens in `intake` (share or paste) and in `matchIntents()`, called from `mqNotif` and 4, 12 and 30 s after coming back to the app (with a cloud sync).
  - M-Pesa on hold lists waiting payments, with **Log now** and **Cancel**.
- Shopping: the pay dialog has **Pay with M-Pesa** (and **Already paid · log**). Its intent carries the groups and items, and `KS.payFromIntent` logs the groups, records the purchases and clears the picks when the SMS arrives.
- The side panel has a new **Pay** tile. `window.__kbNoNav` stops navigation in tests.

## 36.0
- Pay with M-Pesa: **Open Safaricom SIM toolkit** is the main button. The SIM choice is saved in localStorage `kibubu-stksim`: 1 = `com.android.stk`, 2 = `com.android.stk2`, 3 = `com.android.stk/.StkLauncherActivityII` (MediaTek phones). The M-PESA app and *334# remain as alternatives.
- Before opening, a card shows the exact menu path (Buy Goods / Pay Bill / Send to Pochi la Biashara / Send Money), the number (copied, ready to paste), the account, the amount and the PIN step.
- No app can type into the SIM toolkit: Android only accepts the user's own typing there. The number is put on the clipboard instead.

## 36.1
- Phones name their SIM toolkit differently. `STK_ALL` lists the known names: com.android.stk; com.android.stk/.StkLauncherActivityII; com.android.stk2; com.android.stk/.StkMain; com.mediatek.stk; com.sec.android.app.stk. SIM 2 tries the SIM-2 names first.
- Every intent carries `S.browser_fallback_url` = this page + `#stkfail=<name>`. If a name is missing, Chrome comes straight back to Kibubu instead of opening the Play Store ("Item not found"). Kibubu marks that name as missing (`kibubu-stkbad`) and offers the next one.
- Coming back from the toolkit without the fallback means it opened, and the name is remembered (`kibubu-stkok`). Changing the SIM choice resets both.

- **36.1 (final):** web links can't open the SIM toolkit or the M-PESA app, because Chrome adds CATEGORY_BROWSABLE to intent: links and those apps don't accept it. That is what caused the Play Store "Item not found". The fix is in APK 36.1 (versionCode 6):
  - new `io.github.hkaguri.twa.StkActivity` (smali, translucent, BROWSABLE, scheme `kibubu-stk`). It opens the launcher entry in a package containing "stk" whose label contains "safaricom" (else the first SIM toolkit), or, with `?app=<package>`, that app's launch intent.
  - Manifest `<queries>`: MAIN/LAUNCHER and the package com.safaricom.mpesa.lifestyle.
  - The web side opens `intent://open[?app=…]#Intent;scheme=kibubu-stk;package=io.github.hkaguri.twa;S.browser_fallback_url=…#stkfail=1;end`. Without the new APK, the fallback shows "Update the Kibubu app". The name rotation and SIM picker from 36.0 were removed.
- **Own M-Pesa only:** the Pay sheet has "Paid from" (default: your own M-Pesa). Any other account hides the M-Pesa steps and shows **Log it**. In the shopping dialog, "Pay with M-Pesa" shows only when the account is your own M-Pesa; otherwise the main button is "Log KES x".

## 36.2
- Waiting payments (pay intents) never expire while the phone is offline. `markNet()` records being offline (`kibubu-wasoffline`) and the moment the internet returns (`kibubu-onlinesince`). An intent expires only after 2 hours online, counted from max(its start, back-online time). `intentFor` accepts any SMS from 10 minutes before the intent onward while it is still waiting. Sharing the SMS while offline files it locally (outbox), and a later forwarded copy is caught as a duplicate by its M-Pesa code.

## 36.3 (includes 36.2)
- **Pay with M-Pesa from the entry screen:** a green **Pay with M-Pesa** button shows beside Log it when `payMpOk()`:
  - it is a new entry (not an edit)
  - your switch is on (`mpOn()`, setting `mpesapay:<who>`, default on, changed only in your own Settings › Notifications)
  - Paid from is your own M-Pesa (`ownMp()` = "M-Pesa <your name>")
  - the type is Expenses, Transfer, or a Savings deposit
- It closes the sheet and opens `KF.payNow({kind:'tx', payload:{draft}})`, which has no purpose, category or Paid-from fields because the entry already has them. When the SMS arrives, `fileIntent` saves the draft as it was, with the SMS amount and date, the payee and M-Pesa code in the note, and the transaction cost from the same account.
- **Moving money to M-Shwari or cash:** those SMS (withdrawals, "transferred to M-Shwari") match only an entry you started (`kind 'tx'`), never a fare or shop payment.
- **Switch off:** with your switch off, the Pay tile, the shopping Pay with M-Pesa button and the entry-screen button all disappear.

## 36.4 Menu helper (APK 36.4, versionCode 7)
- `io.github.hkaguri.twa.PayHelper` is an AccessibilityService written in smali (res/xml/kibubu_pay_helper.xml; label "Kibubu Pay helper"). StkActivity passes it `?steps=` via `PayHelper.setJob`, which is valid for 90 s. `?settings=1` opens Accessibility settings, and a toast appears when steps are given but the helper is off.
  - Step language: `t:<exact menu text>` taps (clicking the nearest clickable parent), `t?:` taps if present (otherwise it is skipped once an input field shows), `i:<word>:<value>` waits for a screen whose text contains <word> and has an editable field, sets the text, then presses OK.
  - It acts only on packages containing "stk", waits 450 ms between actions, stops and clears as soon as any text contains "pin", and stops on any error.
- Web: `KF.stkSteps(payee, amount)` builds the steps from Henry's SIM toolkit (screenshots, 25 Dec 2026):
  - Send money: M-PESA › Send Money › Enter phone no.
  - Lipa na M-PESA › Pay Bill (business no. › account › amount)
  - Lipa na M-PESA › Buy Goods and Services (till no › amount)
  - Lipa na M-PESA › Pochi La Biashara (phone › amount)
- Steps are sent only when the user has said the helper is on (`kibubu-helperon`, set from Pay › "⚡ Skip the menus" › It's on). `helperSetup()` explains and links to Accessibility settings, including Android 13's "Allow restricted settings" step.

## 36.5
- Google Play Protect blocks the 36.4 APK ("App blocked to protect your device"): apps installed from outside the Play Store that ask for the Accessibility permission are blocked in Kenya, with no override. The menu-helper set-up link is hidden, so steps are never sent unless `kibubu-helperon` was already set. The 36.1 APK stays the app to use: it opens the Safaricom SIM toolkit, and the number is copied with the exact menu path shown. `Kibubu-36.4.apk` is kept only for reference, not to be installed.

## 36.6
- 36.5 hid the helper, but Henry got the 36.4 app installed and switched the helper on. Paying only opened the SIM toolkit main menu: the steps went only after "It's on" was tapped, and the helper acted only on screen-change events, so a menu already showing was missed. Fixes:
  - **Web:** steps always go with the SIM toolkit button when a payee is chosen (an app without the helper ignores them). The set-up link is back.
  - **APK 36.6 (versionCode 8):** PayHelper keeps `sInst`. `setJob` calls `kick()`, and a Handler re-runs `process()` every 0.6 s (`PayHelper$Tick`) while a job is running. `process()` checks the active window's package (contains "stk") instead of the event's package.


## 36.7 (web) + app 37.7
- Pay with M-Pesa now goes through *334# instead of the SIM toolkit. The Safaricom SIM toolkit on Henry's Samsung hides its menu items from accessibility services (only the title is readable), so Kibubu Pay helper could never tap them. The *334# reply boxes are ordinary Android dialogs (com.android.phone) that it can read.
- App 37.x (StkActivity): kibubu-stk://open?steps=… dials *334# (ACTION_CALL, asks for the phone-call permission once) and hands the steps to PayHelper. If the last try did not finish, the "Kibubu helper check" screen shows the helper's history first.
- PayHelper on *334#: picks numbered lines by name (first 6 letters, ignoring case and punctuation), types values into the box and presses Send, handles sub-menus (Send Money › Send Money to Any Network), stops at "Enter M-PESA PIN". On "Connection problem or invalid MMI code" it presses OK and redials after 5 s (3 tries).
- Web: button "Pay with *334#", card path "*334# › Lipa na M-PESA › …", "Dial *334# myself" for the manual route.


## 36.8 (web)
- intentFor: bank SMS (src 'bank', e.g. Co-op "MPESA transfer of KES 100 to …") never confirm a Kibubu payment; the SMS's M-PESA time must be within 15 min after Pay was tapped (PI_WIN), so a payment cancelled at the PIN can't catch a later unrelated SMS. addIntent replaces an earlier waiting try with the same amount and label.
- Data fix 26 Dec: entry my44vtftic6dqaqm (+L) "Transport to Work 100 · ULQLE7VHNP" marked deleted (it was a Co-op → M-Pesa Essie transfer matched to a cancelled test); its inbox row set back to "new" so it joins the 10 × Bank to M-Pesa cluster.


## 36.9 (web)
- payMpOk() returns false for a draft filled in from an SMS (fromSms: smsParty / smsId / smsGrp set by applySms, or an M-Pesa code in the note). Approving from M-Pesa on hold, or pasting an SMS, shows only Log it, never Pay with M-Pesa.


## 37.0 (web) — includes 36.8 and 36.9
- parseBank captures the recipient's phone (p.phone, 0 + last 9 digits); the cluster key is bank>(person or NAME)>phone, so only transfers to the same name AND number within an hour are bundled.
- whoByName: Henry only by KAGURI, Essie by NDUUME or ESTHER/ESSIE … MUMO; a first name alone is another person (Bank to expense).

## 37.1 (web) + Code.gs (redeploy as a New version)
Audit fixes approved by Henry on 26 Dec:
- Speed: allTx() is cached per change of entries/outbox with an id index (txById/linkOf/mainOf O(1)); sync applies all pulled entries to one copy and saves once (LocalDB.putAll). 3,650 entries: PIN→Home 0.15 s (was 5.6 s), save 0.29 s (was 1.1 s).
- Sync: phone sends `since`; Code.gs returns only entries/settings changed since then (+ `gone` ids), full sync every 6 h. Code.gs writes only changed rows (new rows as one block). Typical sync reply 6 KB (was ~50 KB, 762 KB at 3,650 entries).
- SMS: 1,000 per person per 6 h handled normally; more are still stored (no notification each); only >5,000 refused. On hold: oldest first, 30 at a time, true count (smsTotal) shown as "and N more". "M-Pesa moves waiting" notification only 7am–9pm.
- Balance corrections (note "recon" / "Balance correction") count in balances but not in monthly savings, budget actuals, plans or streaks (isCorrection).
- Budget morph: one element carries view-transition-name budpc at a time. Edit confirmation says "this expense entry". No per-person setting saved without a signed-in person (photo:null).
- Developer › Health & tests (Henry): runDevTests() in features.js; read-only, sandbox flag window.__kbSandbox blocks setSetting and budget alerts while a 10×/50× copy is timed.

## 37.2 (web, includes 37.1) + app 37.8 — Henry's notes of 26 Dec
- Freeze on open: config.js is a blocking script and sw.js fetched it network-first with no timeout, so weak data held the app on the static lock screen. Now cache-first with a background refresh (first open only waits). Tested with a 25 s config.js: PIN screen ready in 0.1 s.
- Already-logged payments: loggedTwin(p) finds a hand-logged expense (same amount ±0.5, within a day, own M-Pesa line, no M-Pesa code). M-Pesa on hold shows "Looks already logged" with Link to it / Log again; a pasted SMS asks the same. linkTwin adds "· M-Pesa CODE" to the entry and logs the transaction cost as its own expense.
- Pay intents wait 24 h (PI_TTL); matching still needs the SMS's M-PESA time within 15 min after Pay was tapped, so late-forwarded SMS file themselves.
- Pay card shows an offline note (*334# works without data; Kibubu files the payment once online).
- App 37.8 PayHelper.watch(): on the M-PESA menu with no step forward for 15 s (not while "USSD code running") the helper stops, notes it, and shows a toast telling the person to finish by hand. sProg resets on tapped/typed/chose/redial notes and at each job.

## 37.3 (web, includes 37.1 and 37.2) — desktop layout and same PIN everywhere

- **desk.js (new file, cached by sw.js).** Turns on at 1100px wide and up, so phones and the Android app never see it. It adds a sidebar (sections, tools, savings, sync status, profile, lock), lays Home, Budget, Savings, History and Me out in columns, turns the entry sheet into a centred window and the full-screen tools (Ask Kibubu, Calculator, Shopping, Money plan) into right-hand drawers, and restyles the lock and setup screens as two-panel screens. It wraps a few blocks of Home, Savings and History in `display:contents` groups, so on a phone nothing moves.
- **Keyboard (desktop only):** N new entry, 0–9 and Enter type the amount and save, 1–4 sections, 5 settings, / search, [ ] months, H hide balances, A Ask Kibubu, L lock, Esc closes, ? lists them. On the lock screen the PIN can be typed.
- **Pay on a computer:** only "Pay from my phone" shows; Kibubu shows what to type on the phone and waits for the M-Pesa SMS as usual. It never tries to dial from a computer.
- **Same PIN on every device (the website login problem).** PINs set before profiles synced to the sheet lived only on the phone, so a new browser knew only the default 2027 and the real PIN looked "wrong". Now: (1) after a correct PIN, the phone uploads the PIN profile to the sheet once if the sheet has none, keeping the time it was set so a newer PIN elsewhere still wins; (2) a new phone or computer does not check any PIN until its first sync has fetched the profiles, and the lock screen says why (wrong family code with a button to retype it, needs verification, offline, or still fetching). sync.js now records `errCode`.
- **Two small fixes found while building:** Settings › Lock now passed the click event as a person and did not lock; the Pay window took over the click handler of every `[data-go]` button, so each tab tap after using Pay logged an error. Both are scoped now.

## 37.4 (web, includes 37.1–37.3) — the new looks

- **looks.css (new file, cached by sw.js, linked at the end of index.html).** Three new interfaces on top of the shared interface layer: `sunrise` (Morning light), `hearth` (Evening hearth), `kenya` (Kenyan colour). Each has a light and a dark palette. `html[data-v2]` marks any of the three, so shared new-generation rules live in one place; per-look rules use `[data-ui=…]`. No script, rule or data changed: this is styling only.
- **Brightness:** setting `tone:<who>` = auto | light | dark (Settings › Look & theme › Brightness, shown with the Signature theme). Auto follows the phone's dark mode and updates live.
- **Switch-over, once per person:** after the first unlock on 37.4 (and only once this device has synced), `newLookOnce` saves the old look in `uiprev:<who>` ({ui, mode}), moves the person to Morning light with the Signature theme, sets `newlook:<who>`, and shows a welcome window to pick a look or go back. The lock screen moves to the new Karibu design (`kibubu-lockskin` = karibu, previous kept in `kibubu-lockskin-prev`).
- **Going back:** the welcome window's "Go back to my old look", or Settings › Look & theme › "Go back to my previous look (…)", restores `uiprev` exactly (interface, theme and lock screen). Every old interface and lock screen stays in the pickers.
- **Karibu lock screen:** greets by time of day and name, takes its colours from the phone owner's look. `NEW_LOOKS` is now defined before the lock code, because the lock screen draws at start-up.
- **To build on a look:** add rules to looks.css under `[data-ui=sunrise]` (or hearth / kenya), or add a fourth look: one line in `UIS`, an entry in `NEW_LOOKS` and `UI_TITLES`, and its palettes in looks.css.

## 37.5 (web + Code.gs, includes 37.1–37.4) — Money journal

- **journal.js (new file, cached by sw.js).** Notes of six kinds: Craving, Resisted, Impulse buy, Money win, Worry, Reflection, each with what happened, triggers, a feeling (1–5) and an optional amount. Stored one per family setting `jn:<who>:<id>` = {at, type, txt, trig[], feel, amt, kept, priv, ed, del, tx, cat}, so they sync like every other setting.
- **Money kept** (Resisted and Money win only): the writer chooses "Just count it" (journal only, balances untouched, because no money moved) or "Move it to savings" (after saving, Kibubu opens a Savings entry with the note "Kept: …"; the summary's "Moved to savings" counts only real Savings entries with that note).
- **Honest by design:** each note shows whose it is and when; edits show "edited <date>"; a deleted note leaves "Henry deleted a note written <date>". Only the writer can edit or delete.
- **Sharing:** shared with the partner by default; "Only me" notes are held back by Code.gs `settings_` (the other person's devices receive a hidden placeholder, never the text). The owner of the Google Sheet can still read every row in the sheet itself.
- **Views:** Money journal panel (Home card, desktop sidebar, `?journal=new` / `?journal=week` links) with Notes and Summary, by Day, Week, Month, Year or All time, for Both, Henry or Essie. Summary: urges held back, money kept, moved to savings, impulse spending, plain-language insights, triggers, time of day, busiest day, kinds of notes, and Share.
- **Prompts:** (1) after an expense in a category with no plan or over its plan, once per category per day: "Want to note what led to it?"; (2) daily evening check-in: the Home card turns into "Evening check-in" from 7pm if you have no note today, and Code.gs adds "How did money go today?" to the 8pm evening notification; (3) weekly review: Sunday 6pm notification with the week's notes, urges held back and money kept, and a "Review my week" Home card on Sunday evening. Routine prompts stay inside 7am–9pm and respect the reminder setting.
- **Code.gs:** `settings_(incoming, since, viewer)`, `journal_(who)`, journal lines in `kibubuHourlyRun_`. Redeploy (Manage deployments › Edit › New version).

## 37.6 (web, includes 37.1–37.5) — categories
- New Expenses category **Lost money** (money sent to a wrong number that could not be reversed). The 26 Dec KES 60 Pochi payment to a wrong number (ULQ2J7YTQE) was moved to it in the sheet; it stays on M-Pesa Henry.
- "Misceleneous transport" is now **Miscellaneous transport** everywhere: category list and plans (appdata), history (hist.json, 63 entries), Ask Kibubu, and the 26 Dec sheet rows. `CAT_FIX` in index.html reads the old spelling (older entries, budgets saved under the old name) as the new one.
- "Misceleneous Expenses" keeps its old spelling for now.

## 37.8 (web + Code.gs, includes 37.1–37.7) — good habits built in, statement check
- **Account is required:** a new expense or income can't be saved without the account it came from or went into. The "No account" chip is gone for new entries (edits of old entries still allow it). The default is the last account used, or the person's own M-Pesa.
- **M-Pesa fee, estimated:** a payment typed by hand from your own M-Pesa shows "M-Pesa fee KES x". The estimate comes from Safaricom's tariff (Send money / Pochi and Agent withdrawal tables in `MPESA_FEES`; Buy Goods is free; Paybill fees vary, so it starts at 0 and can be typed). You can pick how you paid, change the amount or remove it. Airtime, M-Shwari, Fuliza and charges get no fee. The fee is logged as Transaction Charges from the same account, with story `Estimated M-Pesa fee for <entry id>`. When the SMS or the statement later links the entry, the estimate becomes the real fee (or is removed if there was none), so it is never counted twice.
- **Own money is a transfer:** saving an expense whose note is the partner's name, M-Shwari, Co-op/Yea, Cytonn or an agent withdrawal asks "Is this your own money moving?" and offers to save it as a transfer (`KH.ownTarget`). Notes like "for Essie's budget" do not trigger it.
- **Categories follow your choices:** new M-Pesa messages and statement lines get a category from Henry's rules (pharmacy/chemist → Medication, Pronto and Pork City → Treat Eating Out, butchery/supermarket/Chokamatt → Supermarket Shopping, Sportpesa and other betting → Gambling, KPLC → Electricity, TINGG/Direct Pay → Wifi), then from what that payee was logged as before (`KH.catFor`). Nothing personal is shipped in the app: the payee history is read from your own entries on the device.
- **Cash card on Home:** when your cash account holds KES 100 or more and nothing has been logged from it for 2 days, Home asks what it went on (Log cash spending, Count my cash, Later).
- **Statement check (Tools › Statement check, `habits.js`):** upload the M-Pesa statement PDF (password supported; pdf.js is bundled as `pdf.min.js` + `pdf.worker.min.js` and loads only when used) or its text. Kibubu checks only your own M-Pesa and refuses another person's statement. It lists: not in Kibubu (Log one, or Log all that have a category, each with its fee); logged without its code (Link: adds the code and the real fee); different amount; logged twice; and compares the closing balance with Kibubu, with a one-tap balance correction. Fuliza and M-Shwari loan lines are left out.
- **New categories:** Gambling (Expenses) and Gambling winnings (Income).
- **Code.gs:** the CSV feed to the Excel workbook (Kibubu Live) now leaves out balance corrections, so they no longer show as savings in the workbook. Redeploy Code.gs (Manage deployments › Edit › New version).
- **Data work done in the sheet (not code):** M-Pesa statement entries added for 3 Jan 2023 – 25 Apr 2026, 26 Apr – 3 Jun 2026 and 26 Sep – 21 Dec 2026, each with all its M-Pesa codes, and balance corrections dated 25 Apr, 3 Jun and 21 Dec 2026 so every balance stayed the same.
- **Tests:** scenario 20/20, Code.gs security 50/50, and a browser test of every new part (account required, fee 7 for a 300 send and 0 at the supermarket, fee linked from the statement without doubling, transfer prompt, rules, statement check from text and from a locked PDF, cash card).

## 37.7 (web + Code.gs, includes 37.1–37.6) — receipt photos that sync
- **Bug fixed:** adding (or removing) only a receipt photo on an entry that was already logged showed "No changes" and threw the photo away. Now it saves straight away, with no edit confirmation, because no money changed.
- **Sync:** photos are still kept on the phone that took them, and are now also uploaded to a **Kibubu Receipts** folder in the family Google Drive (Code.gs `rc_put`, `rc_get`, `rc_del`; one `<entry id>.jpg` per entry, only inside that folder). Each upload or removal is recorded as the family setting `rc:<entry id>` = {at, by} or {del}. Offline uploads wait in a queue (`kibubu-rcq`) and go out when back online.
- **Review:** every entry with a receipt shows 📎 on all devices; tapping 📎 opens the photo with the entry, who added it and when, tap-to-zoom, Save photo and Share. Opening the entry also shows the photo, fetched from Drive if this device does not have it.

## 37.9 — Simple Home
- New file simple.js (window.KU). Per-person setting `home:<who>` = {mode:'simple'|'full', pins:[up to 4 ids]}. Defaults: Essie simple, Henry full.
- Simple adds `html[data-home=simple]`: hides stats, who-spent, quick add, plan-tool strip, challenges/meals/journal/AI cards, savings bubble and edge tab; shows a big Add button, four shortcut tiles, max 3 alerts, 4 latest entries; Savings tab swaps for More.
- More screen (#morep) lists every feature in four groups, with Simple/Full switch and star pins. Health & tests only for Henry.
- Settings › Home layout opens More. Back button closes More. Desktop layout (html.desk) is never simple.
- Code.gs (37.9): the workbook CSV feed now sends balance corrections as Type "Correction" (was: left out). Workbook v13 adds them to balances only.

## 38.0 — Year in Kibubu
- New file year.js (window.KY). Story of a year from allTx() + hist.json, corrections left out, linked rows left out except for savings growth.
- Cards: intro (year chips), money out, money in, weekly rhythm, biggest day, savings, cost of money (Transaction Charges, Fuliza, Loan interest), habits, summary with a title. Fewer than 3 entries in a year gives one "not enough yet" card.
- Essie: her entries only. Henry: Me (his entries plus the workbook history) or Family.
- Share builds a 1080x1920 PNG on a canvas and uses the share sheet, or downloads it.
- Home card 15 Dec to 31 Jan (dismiss per person per year); always under More › Understand. Back button closes it.

## 38.1 — sound for Year in Kibubu
- Music: an original benga-style loop (D–G–A–G, 128 bpm) made live with Web Audio; no audio files. Quieter while the narrator speaks. Stops when the story closes or the app goes to the background.
- Narration: speechSynthesis reads each card's line. Swahili/Sheng line when the phone has a Swahili voice (sw), otherwise an English line, preferring an en-KE voice.
- Music and narration each have an on/off button at the top, remembered per person.

## 38.2
- Narration in English only, rewritten lines; picks the most natural-sounding English voice on the phone (network/neural voices first, en-KE preferred). Music now off by default.

## 38.3
- Credit Bank statements (393, 477) loaded 2023–2025 as mcb#####stmt3012. New accounts Credit Bank 393, Credit Bank 477, CBL Chama (owner Henry). New categories: Welfare; Credit Bank Salary, Refunds, Chama dividends, Loans repaid to me.

## 38.4 (1 Jan 2027)
- New savings account Absa Essie (owner essie), in appdata.json cats.Savings and owners.
- Sheet: Waanzilishi Capital (mwzloss3112) and Caritas MFB (mcarloss3112) written off as Expenses > Lost money on 31 Dec 2026; both now 0.
- Sheet: Essie Thika Sams salary 30 Dec 2026, 15,000 into Absa Essie (mess3012sal), EFT charge 232 (mess3012eft).
- Workbook v13f: Absa Essie row at Budget Planning 70 and Savings 86.
