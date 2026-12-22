/**
 * Kibubu family sync — free, runs in your own Google account.
 * Setup: paste this into Extensions › Apps Script of a new Google Sheet, run "setup" once,
 * then Deploy › New deployment › Web app (Execute as: Me, Who has access: Anyone).
 */
const SHEET = 'Kibubu Entries';
const HEAD = ['Date', 'Type', 'Category', 'Amount', 'Details', 'Logged by', 'Note', 'Narration', 'ID', 'Logged at', 'Updated at', 'Deleted'];
const C = { date: 0, type: 1, cat: 2, amt: 3, details: 4, by: 5, note: 6, story: 7, id: 8, at: 9, upd: 10, del: 11 };

function setup() {
  const p = PropertiesService.getScriptProperties();
  let key = p.getProperty('KEY');
  if (!key) { key = String(Math.floor(100000 + Math.random() * 900000)); p.setProperty('KEY', key); }
  sheet_();
  SpreadsheetApp.getActive().setSpreadsheetTimeZone('Africa/Nairobi');
  Logger.log('Your Kibubu family code is: ' + key + '   (type it into Kibubu › Me › Family sync on both phones)');
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET);
  if (!sh) {
    sh = ss.insertSheet(SHEET, 0);
    sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold').setBackground('#ff4a1c').setFontColor('#111111');
    sh.setFrozenRows(1);
    sh.setColumnWidth(5, 320);
    sh.hideColumns(C.id + 1, 4);
  }
  return sh;
}

function doGet(e) {
  const p = (e && e.parameter) || {};
  if (p.format !== 'csv') return ContentService.createTextOutput('Kibubu sync is running.');
  if (String(p.key || '') !== PropertiesService.getScriptProperties().getProperty('KEY')) return ContentService.createTextOutput('Wrong family code');
  // Live feed for Excel Power Query: every entry that is not deleted, oldest first
  const sh = sheet_(), tz = Session.getScriptTimeZone(), n = sh.getLastRow();
  const vals = n > 1 ? sh.getRange(2, 1, n - 1, HEAD.length).getValues() : [];
  const day = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).slice(0, 10);
  const q = v => { const s = String(v == null ? '' : v); return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  const rows = vals.filter(r => r[C.id] && !r[C.del] && r[C.date] !== '')
    .map(r => ({ d: day(r[C.date]), at: r[C.at] instanceof Date ? r[C.at].getTime() : 0, r: r }))
    .sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : a.at - b.at)
    .map(x => [x.d, x.r[C.type], x.r[C.cat], Number(x.r[C.amt]) || 0, x.r[C.details], 'k:' + x.r[C.id] + '|' + String(x.r[C.by]).toLowerCase() + '|' + x.at].map(q).join(','));
  return ContentService.createTextOutput(['Date,Type,Category,Amount,Details,Ref'].concat(rows).join('\r\n')).setMimeType(ContentService.MimeType.CSV);
}

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad request' }); }
  if (String(req.key || '') !== PropertiesService.getScriptProperties().getProperty('KEY')) return out({ ok: false, error: 'key' });
  if (req.op === 'ask') { try { return out(ask_(req)); } catch (x) { return out({ ok: false, error: 'ai', detail: String(x && x.message || x).slice(0, 160) }); } }
  const lock = LockService.getScriptLock();
  lock.waitLock(25000);
  try {
    const sh = sheet_(), tz = Session.getScriptTimeZone();
    const n = sh.getLastRow();
    const vals = n > 1 ? sh.getRange(2, 1, n - 1, HEAD.length).getValues() : [];
    const at = {};
    vals.forEach((r, i) => { if (r[C.id]) at[String(r[C.id])] = i; });
    const changes = req.changes || [];
    changes.forEach(c => {
      const i = at[c.id];
      if (c.del) { if (i !== undefined) { vals[i][C.del] = 'yes' + (c.reason ? ' — ' + String(c.reason).slice(0, 200) : ''); vals[i][C.upd] = new Date(); } return; }
      const p = String(c.d).split('-').map(Number);
      const row = [new Date(p[0], p[1] - 1, p[2]), c.type, c.cat, Number(c.amt), c.details, c.byName, c.note, c.story, c.id, c.at ? new Date(c.at) : '', new Date(), ''];
      if (i !== undefined) vals[i] = row; else { at[c.id] = vals.length; vals.push(row); }
    });
    if (changes.length && vals.length) {
      sh.getRange(2, 1, vals.length, HEAD.length).setValues(vals);
      sh.getRange(2, 1, vals.length, 1).setNumberFormat('dd mmm yyyy');
      sh.getRange(2, 4, vals.length, 1).setNumberFormat('#,##0.00');
    }
    const day = v => v instanceof Date ? Utilities.formatDate(v, tz, 'yyyy-MM-dd') : String(v).slice(0, 10);
    const entries = vals.filter(r => r[C.id] && !r[C.del] && r[C.date] !== '').map(r => ({
      id: String(r[C.id]), d: day(r[C.date]), type: String(r[C.type]), cat: String(r[C.cat]), amt: Number(r[C.amt]) || 0,
      note: String(r[C.note] || ''), story: String(r[C.story] || ''), by: String(r[C.by] || '').toLowerCase(),
      at: r[C.at] instanceof Date ? r[C.at].getTime() : 0
    }));
    return out({ ok: true, entries: entries, settings: settings_(req.settings || []), sheetUrl: SpreadsheetApp.getActive().getUrl() });
  } finally { lock.releaseLock(); }
}

/* Budgets and photos shared by both phones. One row per setting; the newest change wins. */
const SETTINGS = 'Kibubu Settings';
function settings_(incoming) {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SETTINGS);
  if (!sh) { sh = ss.insertSheet(SETTINGS); sh.getRange(1, 1, 1, 4).setValues([['Key', 'Value', 'Updated (ms)', 'By']]).setFontWeight('bold'); sh.setFrozenRows(1); }
  const n = sh.getLastRow();
  const vals = n > 1 ? sh.getRange(2, 1, n - 1, 4).getValues() : [];
  const at = {}; vals.forEach((r, i) => at[String(r[0])] = i);
  let changed = false;
  incoming.forEach(x => {
    if (!x || !x.key) return;
    const i = at[x.key], row = [x.key, String(x.v).slice(0, 49000), Number(x.at) || 0, x.by || ''];
    if (i === undefined) { at[x.key] = vals.length; vals.push(row); changed = true; }
    else if (Number(x.at) > Number(vals[i][2])) { vals[i] = row; changed = true; }
  });
  if (changed && vals.length) sh.getRange(2, 1, vals.length, 4).setNumberFormat('@').setValues(vals);
  return vals.map(r => ({ key: String(r[0]), v: String(r[1]), at: Number(r[2]) || 0, by: String(r[3] || '') }));
}

/* ---------------- Kibubu assistant: open-ended answers from Google Gemini (free tier) ----------------
   Setup: get a free key at https://aistudio.google.com/app/apikey, then in Apps Script go to
   Project Settings > Script properties > Add property: GEMINI_KEY = your key. Run testAI once to approve. */
function ask_(req) {
  const P = PropertiesService.getScriptProperties();
  const key = P.getProperty('GEMINI_KEY');
  if (!key) return { ok: false, error: 'nokey' };
  const model = P.getProperty('GEMINI_MODEL') || 'gemini-flash-latest';
  const parse = req.mode === 'parse';
  const sys = parse
    ? 'You turn a spoken or typed instruction into ONE Kibubu money entry for a Kenyan family (Henry and Essie). Reply with JSON only: {"type":"Expenses|Income|Savings|Transfer","amount":number,"category":string,"account":string,"to_account":string,"date":"YYYY-MM-DD","note":string,"withdraw":boolean}. category must be copied exactly from DATA.categories[type] (for Savings it is the savings account). account is copied exactly from DATA.accounts: for Expenses the account it was paid from, for Income the account it went into, for Transfer the source; to_account is the Transfer destination. Use DATA.today for relative dates. If you cannot tell the amount, reply {"error":"short question asking for what is missing"}.'
    : 'You are Kibubu, the friendly family money assistant for Henry and Essie in Kenya. Amounts are in Kenyan shillings (KES). Answer ONLY from DATA (budgets, actuals, forecasts, balances, goals, debts, recurring entries and recent entries). Be concise and practical: lead with the answer and real numbers, then at most 4 short bullet points. When predicting, say what it is based on. Never invent transactions. You cannot log entries yourself: if asked to record something, tell them to phrase it as a command, e.g. "add expense 500 transport from M-Pesa today". Light Swahili greetings are welcome. Not a licensed financial adviser: for big decisions suggest checking with one.';
  const body = {
    system_instruction: { parts: [{ text: sys }] },
    contents: [{ role: 'user', parts: [{ text: 'DATA:\n' + JSON.stringify(req.context || {}).slice(0, 90000) + '\n\n' + (parse ? 'INSTRUCTION: ' : 'QUESTION: ') + String(req.question || '').slice(0, 1000) }] }],
    generationConfig: { temperature: parse ? 0 : 0.4, maxOutputTokens: 900, responseMimeType: parse ? 'application/json' : 'text/plain' }
  };
  const r = UrlFetchApp.fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', { method: 'post', contentType: 'application/json', headers: { 'x-goog-api-key': key }, payload: JSON.stringify(body), muteHttpExceptions: true });
  const code = r.getResponseCode(); let j = {};
  try { j = JSON.parse(r.getContentText()); } catch (x) {}
  if (code !== 200) return { ok: false, error: 'ai', detail: (j.error && j.error.message ? j.error.message : 'HTTP ' + code).slice(0, 160) };
  const c = (j.candidates || [])[0] || {}, parts = (c.content && c.content.parts) || [];
  return { ok: true, answer: parts.map(function (p) { return p.text || ''; }).join('') };
}
function testAI() {
  const r = ask_({ mode: 'chat', question: 'Say hello to Henry and Essie in one short sentence.', context: { today: new Date().toISOString().slice(0, 10) } });
  Logger.log(JSON.stringify(r));
}
