# Kibubu: free offline app for Henry and Essie

Every tool here is free and needs no card:
- **a Google account**, for the family Google Sheet that both phones sync through;
- **GitHub Pages**, where the app lives;
- **PWABuilder**, which turns the app into an APK.

Kibubu works with no internet. Entries are saved on the phone. When the phone is online, they sync to the family Google Sheet, so each phone gets the other's entries. **Me › Download workbook** then gives you the full consolidated Excel workbook (v10) with every entry from both phones in Budget Tracking, with Balance and Effective Date filled in.













## New in Kibubu 28.3: shopping now
1. Tick today's items, then tap **Start shopping**.
2. At the top, enter the cash you're carrying (it starts at today's planned total).
3. Tap the circle as each item goes into your basket. **Left** (your cash) and each **budget line left this month** go down straight away, e.g. 4 eggs take KES 60 off.
4. Change **Got** if you bought fewer or more, and the price if it changed.
5. **Finish** logs only what's in the basket. Anything you didn't get stays ticked for next time.

## New in Kibubu 28.2: buying a little at a time, or in bulk
- **Ticking an item** opens a **Today** box with − / + for the quantity and the **price you actually paid**.
- **Partial buying:** e.g. buy 5 of the month's 30 eggs today and 2 tomorrow. Each item shows *Bought 7 of 30 in December · KES 107* with a progress bar, and the next time you tick it, the quantity left is filled in.
- **Changing prices:** Kibubu remembers the **last price paid** and offers it next time. The list price and the **budget stay the same**.
- **Bulk:** buying more than the month's amount is fine; it shows as extra stock.
- The PDF and **Log** use today's quantities and prices. Purchases sync between both phones (settings `shopbuys:YYYY-MM:<who>`).

## New in Kibubu 28.1
- **Whose budget:** every shopping item counts on **Henry's** or **Essie's** budget, with a sensible default per list. Change it in the item editor, and add new items for either of you.
- **Today's shopping:** tick items from any list, including the other person's, then:
  - **PDF**: download a printable list with tick boxes, grouped by list, with totals per person (or share it to WhatsApp);
  - **Log**: create one entry per budget line and person, e.g. "Shopping for Essie: …", paid from the account you choose.

## New in Kibubu 28: shopping lists and the side tab
- **Side tab** (bottom right, above History): tap it or swipe it left for **Shopping** and the **Calculator**.
- **Shopping lists:** Supermarket (Henry's), Sokoni, Essie's personal items and Medication, taken from the workbook.
  - Either of you can add, change or remove items.
  - **Save** asks "Are you sure?" and shows the budget change, then the other person gets a notification.
- **Budget:** from the month a list is first saved, its totals become the monthly budget for **Supermarket Shopping** (Henry's list + Essie's personal), **Soko Shopping** and **Medication**. These lines show "from list" on the Budget tab.
- **Shopping trips:** tick items as you shop, then **Log as expense** logs the trip in one go. Ticks stay on that phone.
- **Apps Script:** paste the new Code.gs and deploy a **New version**; this is what sends the shopping notification.

## New in Kibubu 27
- **Back button and back swipe:**
  - They close whatever is open (a dialog, the entry screen, a settings panel, the calculator), then return to your previous tab.
  - On Home, Kibubu asks "Are you sure you want to log out?".
  - On the lock screen, back closes the app as usual.
- **History by month:**
  - History shows every entry for the month chosen at the top, with totals.
  - Older entries from the workbook, before Kibubu, are included read-only and marked **W**.
  - The filter can switch to the whole year or all time.
  - The workbook rows come from `hist.json`. Rebuild it from Budget Tracking rows 9–1680 if those rows ever change.

## New in Kibubu 26: calculators
Go to Plan tools › **Calculator**. It has two parts:
- **Calculator:** an everyday calculator that handles percentages (e.g. 1,500 × 12% or 200 − 25%). **Log this amount** puts the answer into a new entry.
- **Planners:** Compound growth, Retirement, Simple interest, Loan (reducing balance or flat rate, with the true yearly cost) and Savings goal.
  - Each planner compares up to 3 scenarios on one chart.
  - **Use my Kibubu numbers** fills in your real savings.
  - Your planners are saved to your profile.

## New in Kibubu 25
- **Automatic M-Pesa:** see your photo › Auto M-Pesa. MacroDroid forwards each M-Pesa SMS to your private link, and Kibubu shows it on Home ready-filled. Duplicates (same M-Pesa code) are ignored.
- **Smart defaults:** a note or M-Pesa name you have used before picks its category and account by itself.
- **Weekly backups:** run `setupBackups` once in Apps Script. Every Sunday at about 2am, a copy goes to Drive › Kibubu Backups, and the newest 12 are kept.
- **Balance check:** on the 1st of each month at 9am, a notification opens the accounts list.
- **System health:** Developer › System health shows sync, verification, reminders, backups, the Gemini key and Auto M-Pesa at a glance. Henry also gets a "Back up now" button.

## New in Kibubu 24: phone verification and notifications
**Upload the app files first and update both phones, then turn security on.** Older app versions can't verify, so they would stop syncing.

1. **Apps Script:** paste the new Code.gs, then Deploy › Manage deployments › ✏️ › New version › Deploy.
2. **WhatsApp codes (free, through CallMeBot):** each person follows the steps on callmebot.com's "Free WhatsApp API" page to get their own API key. Then fill in `SECURITY_SETUP` at the bottom of Code.gs with each person's number, key and email (the email is the backup channel). Choose `setupSecurity` and press Run.
3. **Notifications:** choose `setupNotifications` and press Run. On each phone, go to your photo › Notifications › Turn on.
4. **Emergency:** if a phone can't get a code, Henry approves it from Developer › Trusted phones. Henry's own phone can be approved by running `approveLatestPhone` in Apps Script. `securityOff` turns verification off.

The Excel live feed keeps working with the family code alone.

## New in Kibubu 23
- **Budget tab:**
  - Bars grow in and percentages count up when you open it.
  - Tap any line and it morphs open, showing a progress ring, planned, spent, left, share of plan, a per-day allowance for the rest of the month, the number of entries and the latest 3 entries.
  - Henry changes budgets with the **Change this budget** button inside.
- **Hide balances:** an open eye means balances are showing; a closed eye means they're hidden. This works in every interface and theme.
- **The 🐷 savings bubble** looks the same in every interface.

## New in Kibubu 22: professional interfaces and themes
Tap your photo › **Look & theme**:
- **Interface** sets the design: Big Five, Aristocratic, Minimalist, Office Pro, Laid back or Developer.
- **Theme** sets the colours: Signature (the interface's own), Dark, White, Grey, Blue or Creme. Any theme works with any interface.

Each person's choice syncs to their profile.

## New in Kibubu 21: 6 interfaces
Tap your photo › **Interface**. Each person picks their own, and it follows them to any phone:
- **Big Five**: acacia sunset, leopard spots and animal tabs.
- **Aristocratic**: racing green and gold serif.
- **Minimalist**: white and thin type.
- **Office Pro**: navy dashboard and ledger.
- **Laid back**: gradients and glass.
- **Developer**: the classic look, plus its 5 colour themes.

All the information is the same in every interface. The entry screen is also smaller now: it sits at the bottom with a compact number pad.

## New in Kibubu 20: developer kit (Henry only)

**Settings › 🛠 Developer › Download developer kit.** It asks for Henry's PIN, then saves one zip containing:
- **START HERE.txt**: what's inside and where each part goes.
- **HANDOVER.md**: the full brief to the project (features, architecture, data formats, release steps) plus a ready-made opening prompt for ChatGPT, Gemini or any other AI.
- **app/**: every file exactly as it is on GitHub Pages, including Code.gs.
- **dev/**: the app source before data injection, the build tool and the Excel workbook scripts.
- **backup/**: every entry (CSV) and the shared plans. PINs and photos are left out.

The kit is packed from the live site, so after each update it already contains the new version. Download a fresh one after every update and keep it in your personal Google Drive. It shows your sync address, so don't share it.

## 1. Family Google Sheet and sync script (10 minutes)
1. On a computer, open https://sheets.google.com with your Google account and create a blank sheet called **Kibubu Sync**.
2. Go to **Extensions → Apps Script**. Delete what is there, paste in everything from **Code.gs** (in this folder), and click **Save**.
3. Choose **setup** in the function list at the top and click **Run**. Google asks for permission: click **Review permissions**, pick your account, then **Advanced → Go to (project) → Allow**. You'll see this screen because you wrote the script yourself.
4. Open the **Execution log**. It shows your **family code** (6 digits). Write it down.
5. Click **Deploy → New deployment → Select type: Web app**.
   - Execute as: **Me**
   - Who has access: **Anyone**
   - Click **Deploy** and copy the **Web app URL**. It starts with `https://script.google.com/macros/s/`.

The family code stops strangers from writing to your sheet. Share the code and the URL only with Essie.

## 2. Put Kibubu on GitHub Pages (10 minutes)
1. On GitHub (HKaguri), create a new **public** repository called `kibubu`.
2. Click **Add file → Upload files** and drag in every file from this folder. Commit.
3. Optional: edit `config.js` and paste the Web app URL there, so you only need to type the family code on each phone.
4. Go to **Settings → Pages**. Set Source to **Deploy from a branch**, branch `main`, folder `/ (root)`, and Save.
5. After a minute or two, https://hkaguri.github.io/kibubu/ opens the app.

## 3. Get the APK (5 minutes)
1. Go to https://www.pwabuilder.com, enter `https://hkaguri.github.io/kibubu/` and click **Start**.
2. Choose **Package for stores → Android → Generate package**. Download the zip.
3. The zip contains an `.apk`. Send it to both phones and open it. Allow **install unknown apps** when Android asks.
4. Keep that zip safe. It contains the signing key, and future versions must be signed with the same key.

If you'd rather not use an APK, open the link in Chrome on the phone and tap **⋮ → Add to Home screen / Install app**. It works the same way.

## 4. First use on each phone
1. Open Kibubu, choose your name and enter PIN **2027**. Change your PIN in **Me** straight away.
2. Go to **Me → Family sync**. Paste the Web app URL, type the family code, and tap **Save and sync**.
3. PINs are stored on each phone. Set your PIN on both phones, for both names.

## How it works day to day
- **No internet:** entries are saved on the phone, and the home screen shows how many are waiting.
- **Back online:** Kibubu syncs within seconds. It also syncs every minute while open and whenever you open it.
- **Edits and deletes** reach the other phone.
- **The Google Sheet** shows every entry. You can fix an amount, category, date, note or narration there and both phones pick it up. Leave the hidden columns (ID and the times) alone.
- **The Excel workbook:** Me → **Download workbook** builds v10 with every entry from both phones added to Budget Tracking. Save it to your laptop or OneDrive as usual.
- **Workbook updates:** if you change the workbook later (for example Planning), Henry can use **Me → Developer tools → Upload updated workbook**. Downloads then use your new version and add only entries logged after the upload.

## Updating the sync script (needed once for version 8)
Version 8 shares Henry's budget changes and your photos between the phones. To do that, the Google Sheet needs the new script:
1. Open the **Kibubu Sync** sheet. Go to **Extensions → Apps Script**, replace everything with the new **Code.gs**, and click **Save**.
2. Click **Deploy → Manage deployments**, then the ✏️ pencil. Under **Version**, choose **New version**, then click **Deploy**. The web app address stays the same, so you don't need to change anything on the phones.

A new tab, **Kibubu Settings**, appears in the sheet after the next sync. Leave it as it is.

## Kibubu 19: tidier and sturdier
- **Settings:** tap your photo (top left). Under your family frame there's a grid of tiles: 🎨 Theme, 🪙 Login screen, 🔊 Sounds, 👆 Fingerprint, 🔑 PIN & recovery, 🙈 Hide balances, 🧭 Plan tools, 📊 Excel workbook, ⏰ Check-ins, 🔒 Lock now, ℹ️ About, 🛠 Developer (Henry only, including Family sync), and 🚪 Log out. Tap a tile to open it, and **‹ Settings** to go back. Tap your photo again to return to where you were.
- **Hide balances:** tap 👁 at the top to show •••• instead of amounts everywhere. The amount you're typing stays visible. Each person's choice is remembered.
- **Assistant:** ✨ is now at the top, next to 👁.
- **Entry screen:** fits on one screen with no scrolling. Categories and accounts swipe sideways, and the receipt 📷 🖼 buttons sit next to the amount. 📝 adds a narration.
- **Login screen:** fits any phone without scrolling.
- **Family sync is built in:**
  1. On GitHub, edit **config.js** once.
  2. Paste the Apps Script web app address into `syncUrl`.
  3. Choose what to do with `familyCode`:
     - leave it empty, and each phone asks for the code once when it's set up (recommended, because config.js is a public file);
     - or paste the code to make it fully automatic.
- **Clearing app data or cache:** your entries are safe in the family sheet. Open Kibubu, type your name (and the family code if asked), and every entry, budget, photo, theme and your PIN comes back. Only entries made offline and not yet synced would be lost, so let it sync first. Kibubu also asks Android to keep its storage.
- **Bottom bar colour:** the strip at the very bottom of the phone is Android's navigation bar, coloured when the APK is built. The app's colour is now neutral black. To change the bar, rebuild the APK on PWABuilder (same signing key) and set **Navigation bar color** to `#111111`.

## Kibubu 18: the assistant
Tap **✨** (bottom left) or **Ask Kibubu** on Home. Both of you can use it. Entries are logged as whoever is signed in.
- **Log by voice or text:** tap 🎙 and speak, or type, for example *"add income from Zeno to Yea account 80000 today and specify it being December 2026 salary"*, *"spent 500 on transport from M-Pesa"*, *"transfer 3000 from M-Pesa to M-Shwari"* or *"paid 2,500 KPLC yesterday from Essie's M-Pesa"*.
  - Kibubu shows a card with the type, category, account, date and note. Nothing is saved until you tap **Log it**. **Change** opens the normal + screen.
- **Ask questions:** "how are we doing this month?", "how much did I spend on transport this month?", "balance of M-Pesa", "can we afford 5000 for gifts?", "what did Essie log yesterday?", "biggest expenses this month".
- **Forecasts:**
  - **Month end:** this month's spending so far, your pace over the last 3 weeks, fixed bills at their plan, and recurring entries still due.
  - **Warnings:** categories heading over budget and unusual weeks.
  - **Goals:** when you'll reach each one.

  **Kibubu thinks** on Home shows the top two.
- **Smart answers (Gemini):** open-ended questions ("why is transport so high and how can we cut it?") and commands Kibubu can't work out go to Google Gemini through your Apps Script. The built-in features work offline and keep everything on the phone. Gemini needs internet. Voice also needs internet on Android.

### Switching on Gemini (free, once, about 5 minutes)
1. Go to https://aistudio.google.com/app/apikey, sign in with your Google account and click **Create API key**. Copy it. It's free and needs no card.
2. Open the **Kibubu Sync** sheet → **Extensions → Apps Script**. Replace the code with the new **Code.gs** and **Save**.
3. Click ⚙️ **Project Settings** (left) → **Script properties** → **Add script property**. Property: `GEMINI_KEY`, Value: your key. **Save**.
4. Back in the editor, choose **testAI** in the function list and click **Run**. Approve the new permission ("connect to an external service"). The log should show a greeting.
5. **Deploy → Manage deployments → ✏️ → Version: New version → Deploy.**

**Privacy:** when you ask Gemini something, Kibubu sends a summary, not the whole sheet. That summary covers this month's and last month's budgets and totals, account balances, goals, debts, recurring entries, and the last 75 days of entries. Google's free tier may use this data to improve its models. If you'd rather not share it, skip these steps: the built-in assistant still works.

## Kibubu 17: sounds
- **Income:** a cash-register "cha-ching". **Expense:** a coin-out "bloop". **Transfer:** a whoosh between accounts. **Savings:** a coin clink. Each comes with a short buzz.
- The sounds also play when you log a recurring entry or a debt payment, or fix a balance.
- Turn them off, or hear each one, in **Me → Your theme → Sounds**. The setting is per phone. The sounds are made inside the app, so there are no files to download and they work offline.

## Kibubu 14–15
- **Receipt camera:** on the + screen, tap **📷 Take receipt photo** to open the camera straight away, or **🖼 Gallery** to pick an existing photo. **📷 Retake** replaces it. Receipts stay on the phone that took them.
- **Login screens:** in Me, go to **Login screen** and pick one. There's a screen for every Kenyan shilling, each in its own colours:
  - Coins, with a ridged rim, the number and the Swahili name: **Moja (KES 1), Tano (KES 5), Kumi (KES 10), Ishirini (KES 20), Arobaini (KES 40)**.
  - Notes, with banknote-style fine-line rosettes, wavy lines and the big denomination: **Hamsini (KES 50), Mia (KES 100), Mia Mbili (KES 200), Mia Tano (KES 500), Elfu (KES 1,000)**.
  - Also **Akiba**, **Chama**, **Harambee** and the Kibubu classic.

  **Rotate** (the default) shows the next one, from 1 bob up to KES 1,000, every time Kibubu opens, locks or logs out. Pick a single screen to keep it fixed. The choice is saved on each phone. These are inspired by the currency. They aren't copies of the Central Bank designs, which can't be reproduced.

## Kibubu 13
- **M-Pesa SMS:** on the + screen, tap **📩 Paste M-Pesa SMS**, or long-press the SMS in Messages and tap **Share → Kibubu** (this needs a rebuilt APK, see below). Kibubu reads the amount, date, who, code and fee, and suggests the category and account. It learns your choices for each shop or person. The M-Pesa fee is logged as Transaction Charges. Pasting the same message twice is blocked.
- **Transfer:** the fourth type on the + screen. It moves money between accounts without counting as spending, income or saving.
- **Plan tools** on Home and in Me:
  - **🔁 Recurring:** rent, salaries, wifi and so on, monthly, every 2 months, weekly or yearly. They appear under **Heads up** when due, and **Log** saves them in one tap.
  - **🎯 Goals:** a target, a deadline and an account (or all savings). Kibubu shows how much to save each month to make it.
  - **🧾 Bills & debts:** what you owe or are owed, with payments. A payment can also log an entry.
  - **🏆 Challenges:** no spending on a category for N days, keep a category under an amount, save an amount this month, or log every day.
  - **📊 Report:** the monthly family summary, shareable on WhatsApp. Home reminds you of it in the first 5 days of each month.
- **Heads up (alerts):** categories at 80% or over budget, recurring entries due within 3 days, and bills due within 7 days.
- **Fix a balance:** tap the 🐷 bubble, then an account, and type its real balance. Kibubu logs the difference as a balance correction.
- **Receipts:** **📎 Add receipt photo** on any entry. Receipts stay on the phone that took them. They don't go to the sheet, to keep syncing fast.
- **History filters:** by account, period or date range, and amount, on top of search, which now also covers narration and amounts.
- **Trends:** in Budget, each category's last 6 months and the change from last month.
- **Meals:** Home shows today's meals from the workbook's Meal Plan (January 2027) and compares the week's planned meal cost with food spending.
- **Shortcuts:** long-press the Kibubu icon for New expense, New income, Transfer or M-Pesa SMS (this needs a rebuilt APK).

### Rebuilding the APK for Shortcuts and Share → Kibubu
These two come from the app's settings file, which Android reads only when the APK is built:
1. On pwabuilder.com, enter `https://hkaguri.github.io/kibubu/` and choose **Android → Generate package**.
2. In the options, choose **Use mine** for the signing key, and upload the key file and passwords from your **first** PWABuilder zip.
3. Install the new APK over the old one. Your data stays.

Everything else in Kibubu 13 works with the normal **Update** banner.

## Kibubu 12
- **Fingerprint login:** in Me, under **Fingerprint login**, tap **Turn on fingerprint** and touch the sensor. On the lock screen, tap **Use fingerprint**. Your PIN always works too. It's set up per phone and per person, using the phone's own fingerprint sensor. Your fingerprint never leaves the phone.
- **Themes:** in Me, under **Your theme**, choose Kibubu, Midnight, Savanna, Ocean or Bloom. Each person's theme syncs and stays until they change it. The lock screen always uses the Kibubu colours.
- **Account box:** when you log an entry, the account side (paid from, received into, moved from) sits in a highlighted box that says what will happen, for example "M-Pesa Henry goes down by KES 750".
- **Savings bubble:** the 🐷 bubble on the right edge shows total savings right now (all time), whatever period the other tabs show. Tap it to see every account.

## Whose phone is it? (Kibubu 11)
- The first time Kibubu opens on a phone, it asks **"Whose phone is this?"**. Type **Henry** or **Essie**.
- **On Essie's phone:** the lock screen shows only Essie. She sees everyone's entries in History, but Henry's open read-only.
- **On Henry's phone:** both names show, because Henry is the developer.
- **Henry on any phone:** tap **Developer sign-in** on Essie's lock screen and enter Henry's PIN. Typing Henry's PIN while Essie is selected opens Essie's profile with developer rights, so Henry can edit or delete any of her entries.
- **PINs are the same on both phones.** They sync, stored scrambled, through the family sheet. Henry should change his PIN from 2027 first, because his PIN is the developer key.
- **To re-assign a phone:** Henry goes to Me → Developer tools → **Set up this phone for someone else**.

## Double entry (Kibubu 10)
- **Expenses** ask which account paid (for example M-Pesa Henry). Kibubu also logs a matching Savings line that takes the amount off that account.
- **Income** asks which account received it. The matching line adds the amount to that account.
- **Savings** entries ask which account the money came from (or went into, for a withdrawal).
- Choose **No account** to skip the matching line. Kibubu remembers each person's last choice.
- History shows one line per entry, for example "Transport to Work · from M-Pesa Henry". The matching lines are still in the sheet and the workbook as Savings rows.
- **Edit:** tap any entry in History. Changing the amount, date or account updates both lines.
- **Delete:** a reason is required (Wrongly added, Duplicate, Wrong amount, Wrong category, Other). It removes both lines. The Google Sheet keeps them, marked "yes — reason (who)" in the Deleted column, as a record.
- **Opening balances:** accounts start from zero. To start an account from its real balance, log a Savings entry into it with the note "Opening balance" and choose **No account**.

## Live Excel workbook (v11)
**CONSOLIDATED FAMILY BUDGET WORKBOOK v11 live.xlsx** pulls Kibubu entries straight from the family sheet when you click **Data → Refresh All**. There's nothing to download and no second copy.

**First, update the sync script once.** The new Code.gs adds a private feed for Excel. Replace the code in Apps Script, click Save, then **Deploy → Manage deployments → ✏️ → Version: New version → Deploy**.

**Then connect the workbook once, in Excel on a computer.** The **Kibubu Live** tab has these steps in column H:
1. Type the sync address in **I4** and the family code in **I5**.
2. Click **I7** and press **Ctrl+C**.
3. Go to **Data → Get Data → From Other Sources → Blank Query → Advanced Editor**. Select all, press **Ctrl+V**, then click **Done**.
4. If Excel asks how to connect, choose **Anonymous → Connect**. If it asks about privacy, choose **Ignore** or **Public**.
5. Click **Close & Load To… → Table → Existing worksheet** `='Kibubu Live'!$A$1` → **OK**.
6. In the query's properties, tick **Refresh data when opening the file** and **Refresh every 10 minutes**.

**How it works**
- Budget Tracking has 2,000 live rows (rows 1681 onwards) that fill from the query. Empty ones look blank.
- The Dashboard, Savings, Calculations and Breakdowns tabs use the live rows like any other entry.
- To type an entry by hand, right-click **row 1681 → Insert → Table Rows Above**, so your typed rows sit above the live rows.
- Refreshing works in Excel for Windows and Mac. Excel on a phone shows the data from the last refresh.

## Updating the app later
Change the files on GitHub and raise `VERSION` in `sw.js` (for example `kibubu-6.1`). Phones show **"A new revamped Kibubu is here"** and update when you tap it. You only need a new APK if the name or icon changes.

## Free limits
Google Apps Script's free limits are far above what two people logging spending will use. GitHub Pages and PWABuilder are free.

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

### 35.0
- Changing a budget now asks you to confirm first. "Back to workbook plan" also asks first.
- A budget added in Kibubu that the workbook does not have shows **New** for its first month. It still goes into Budget Planning in the Excel download.
- Tap an open budget line again to close it.
- Hold and drag the savings bubble or the side tab to move them up, down, or to the left or right edge. Their position is remembered on the phone, including after you log out.

### 35.1
- Deleting a shopping entry takes its items off the shopping list's "bought" count. Earlier deletions are tidied automatically.
- A back swipe now always steps back inside Kibubu and asks before logging out.

### 35.2 (includes 35.1)
- Changing or deleting a logged entry asks first and shows what changes.
- Goals redesigned: progress rings, milestones with confetti, daily, weekly and monthly pace, and a new cheer each time you look. Changing or deleting a goal warns you first.
- The report animates as you scroll, with a sticky summary bar.
- The home card has a "money tank" showing what is left to spend. Tap it to drop a coin in.
- The bottom bar stays solid during tab changes.

### 35.3
- M-Pesa messages with a transaction cost (forwarded, shared or pasted) are logged as two expenses, for example Electricity KES 200 and Transaction Charges KES 5. Each comes out of the same M-Pesa account. The entry screen shows the cost before you save, and you can remove it.

### 35.4
- Report › Bills shows part payments: what is paid, what is left and the due date. The current month shows the bill you are paying now.
- Rent and Water paid as one payment are split automatically: rent stays fixed (KES 13,000), the rest is Water, and part payments fill rent first. Untick "Paid together with Water" on the Rent bill to stop this.
- Notifications are sent as urgent, so they arrive the moment a payment happens, even with Kibubu closed. Every kind of notification has its own fun lines that do not repeat until all the others have been used. Goal reminders alternate with teasers.
- The back swipe steps back inside Kibubu with the app's own glide, and no browser swipe navigation.

### 35.5
- Reports count the workbook history for bills. A month with no records says so, with a one-tap way to record that month's bills, instead of showing them as unpaid.

### 35.6
- The savings panel opens over a blurred background. Tap the blur to close it.
- Notification pictures match the time of day. No more stand-in notifications, and each hourly run sends a single push.
- A soft notification sound, "Kibubu chime.ogg", to choose in Android's settings.

### 35.7
- The landlord's monthly rent SMS (pasted, shared or forwarded) sets that month's Rent (13,000) and Water (the rest).
- Bank of Baroda paybill payments are filed as Rent, split into Rent and Water, with the M-Pesa transaction cost logged separately.

### 35.8
- If a rent payment or bill would mean unusually high water (over KES 2,500), Kibubu asks whether it is all water or whether the extra belongs to Rent.
- Wifi payments to Direct Pay Limited are filed as Wifi, with the transaction cost logged separately.

### 35.9
- **Pay with M-Pesa**: from the shopping list, or the new Pay tile in the side panel (fare, soko, Pochi la Biashara, any till or paybill). Kibubu copies the number and opens the M-PESA app, the SIM toolkit or *334#. When the confirmation SMS arrives, it files the payment (and the shopping items) by itself, with the transaction cost. Saved payees fill in the number for you.

### 36.0
- Pay with M-Pesa opens the Safaricom SIM toolkit (choose SIM 1 or SIM 2 once) and shows the exact menu path and what to paste and type.

### 36.1
- The SIM toolkit button opens the SIM toolkit labelled Safaricom, and the M-PESA app button opens the M-PESA app (needs the Kibubu 36.1 app). The M-Pesa steps appear only when paying from your own M-Pesa; other accounts just log.

### 36.2
- Offline: a payment started in Kibubu keeps waiting for its M-Pesa SMS for as long as you are offline (plus 2 hours once you're back), then files itself. Sharing the SMS to Kibubu files it straight away, even offline.

### 36.3 (includes 36.2)
- Pay with M-Pesa for any entry you log from your own M-Pesa: expenses, moving money to M-Shwari, the bank or another savings account, and savings deposits. Kibubu saves the entry when the M-Pesa SMS arrives, with its transaction cost.
- Each of you turns this on or off for your own M-Pesa in Settings › Notifications › Pay with M-Pesa.

### 36.4
- Menu helper (needs the Kibubu 36.4 app): Pay with M-Pesa goes straight through the SIM toolkit to Send Money, Pochi La Biashara, Buy Goods or Pay Bill, types the number, account and amount, and stops at your PIN. Set it up from Pay › "⚡ Skip the menus".

### 36.5
- The menu helper is set aside: Google Play Protect blocks apps with that permission. Keep the Kibubu 36.1 app. Pay with M-Pesa still opens your Safaricom SIM toolkit, copies the number and shows the exact menu path.

### 36.6
- Menu helper fixed: with the Kibubu 36.6 app and Kibubu Pay helper switched on (Settings › Accessibility › Installed apps), Pay with M-Pesa goes straight to the right SIM toolkit screen and types the details, stopping at your PIN.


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

## 37.3
Desktop layout for the website (desk.js), same PIN on every device, Pay from a computer shows phone steps, Lock now fixed.

## 37.4
Three new looks (Morning light, Evening hearth, Kenyan colour) in light, dark or auto, a Karibu lock screen, and a one-tap way back to the previous look.
