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

function doGet() { return ContentService.createTextOutput('Kibubu sync is running.'); }

function doPost(e) {
  const out = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
  let req;
  try { req = JSON.parse(e.postData.contents); } catch (x) { return out({ ok: false, error: 'bad request' }); }
  if (String(req.key || '') !== PropertiesService.getScriptProperties().getProperty('KEY')) return out({ ok: false, error: 'key' });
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
      if (c.del) { if (i !== undefined) { vals[i][C.del] = 'yes'; vals[i][C.upd] = new Date(); } return; }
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
    return out({ ok: true, entries: entries, sheetUrl: SpreadsheetApp.getActive().getUrl() });
  } finally { lock.releaseLock(); }
}
