/* Kibubu: writes app entries into the Budget Tracking table of the family workbook.
   buildWorkbook(JSZip, template, entries) -> Promise<Uint8Array>
   template = {name, parts:[[path,'t'|'b',content]]}; entries = [{d:'YYYY-MM-DD', type, cat, amt, note}] */
(function (root) {
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
      .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '');
  }
  function serial(d) {
    const [y, m, day] = d.split('-').map(Number);
    return (Date.UTC(y, m - 1, day) - Date.UTC(1899, 11, 30)) / 86400000;
  }
  function attr(tag, name) {
    const m = tag.match(new RegExp('\\s' + name + '="([^"]*)"'));
    return m ? m[1] : null;
  }
  function resolve(base, target) {           // base 'xl/worksheets/sheet5.xml', target '../tables/table4.xml'
    if (target.startsWith('/')) return target.slice(1);
    const parts = base.split('/'); parts.pop();
    for (const seg of target.split('/')) { if (seg === '..') parts.pop(); else if (seg !== '.') parts.push(seg); }
    return parts.join('/');
  }
  function relsPath(p) { const i = p.lastIndexOf('/'); return p.slice(0, i) + '/_rels/' + p.slice(i + 1) + '.rels'; }

  function decode(x) { return x.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&'); }
  function sharedStrings(xml) {
    if (!xml) return [];
    return (xml.match(/<si>[\s\S]*?<\/si>/g) || []).map(si => decode((si.match(/<t\b[^>]*>([\s\S]*?)<\/t>/g) || []).map(t => t.replace(/<t\b[^>]*>|<\/t>/g, '')).join('')));
  }
  function cellRaw(sheetXml, ref) {
    const m = sheetXml.match(new RegExp('<c r="' + ref + '"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)'));
    if (!m) return null;
    const t = attr('<c' + m[1] + '>', 't'), body = m[2] || '';
    const v = (body.match(/<v>([\s\S]*?)<\/v>/) || [])[1];
    const is = (body.match(/<is>[\s\S]*?<\/is>/) || [])[0];
    return { t, v: v === undefined ? null : v, is: is ? decode(is.replace(/<[^>]+>/g, '')) : null };
  }
  function cellText(raw, sst) { if (!raw) return null; if (raw.t === 's') return sst[+raw.v] ?? null; if (raw.t === 'inlineStr') return raw.is; return raw.v === null ? null : decode(raw.v); }
  function fromSerial(n) { const d = new Date(Date.UTC(1899, 11, 30) + n * 86400000); return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()]; }
  function toSerial(y, m, d) { return (Date.UTC(y, m - 1, d) - Date.UTC(1899, 11, 30)) / 86400000; }


  /* ---- budget changes made in Kibubu go into Budget Planning ---- */
  function colNum(c) { let n = 0; for (const ch of c) n = n * 26 + ch.charCodeAt(0) - 64; return n; }
  function colLet(n) { let s = ''; while (n > 0) { const m = (n - 1) % 26; s = String.fromCharCode(65 + m) + s; n = Math.floor((n - 1) / 26); } return s; }
  function putCell(sheet, ref, inner, tAttr) {
    const [, col, row] = ref.match(/^([A-Z]+)(\d+)$/);
    const cellRe = new RegExp('<c r="' + ref + '"([^>]*?)(?:/>|>([\\s\\S]*?)</c>)');
    const m = sheet.match(cellRe);
    if (m) {
      if (/<f t="shared" ref="[A-Z]+\d+:[A-Z]+\d+"/.test(m[2] || '')) return null;      // master of a shared formula: leave it
      const sA = attr('<c' + m[1] + '>', 's');
      return sheet.replace(m[0], '<c r="' + ref + '"' + (sA ? ' s="' + sA + '"' : '') + (tAttr ? ' t="' + tAttr + '"' : '') + '>' + inner + '</c>');
    }
    const rowRe = new RegExp('<row r="' + row + '"([^>]*?)(?:/>|>([\\s\\S]*?)</row>)');
    const rm = sheet.match(rowRe); if (!rm) return null;
    const cells = (rm[2] || '').match(/<c r="[A-Z]+\d+"[^>]*?(?:\/>|>[\s\S]*?<\/c>)/g) || [];
    const mine = '<c r="' + ref + '"' + (tAttr ? ' t="' + tAttr + '"' : '') + '>' + inner + '</c>';
    const at = cells.findIndex(c => colNum(c.match(/<c r="([A-Z]+)/)[1]) > colNum(col));
    if (at >= 0) cells.splice(at, 0, mine); else cells.push(mine);
    return sheet.replace(rm[0], '<row r="' + row + '"' + rm[1].replace(/\/$/, '') + '>' + cells.join('') + '</row>');
  }
  function applyPlan(files, wb, wbRels, plan) {
    const out = { done: 0, skipped: [] };
    if (!plan || !Object.keys(plan).length) return out;
    const tag = (wb.match(/<sheet\b[^>]*>/g) || []).find(t => decode(attr(t, 'name') || '') === 'Budget Planning'); if (!tag) return out;
    const rt = (wbRels.match(/<Relationship\b[^>]*>/g) || []).find(t => attr(t, 'Id') === attr(tag, 'r:id')); if (!rt) return out;
    const path = resolve('xl/workbook.xml', attr(rt, 'Target'));
    const f = files.get(path); if (!f || f.k !== 't') return out;
    let sheet = f.c;
    const sst = sharedStrings(files.has('xl/sharedStrings.xml') ? files.get('xl/sharedStrings.xml').c : '');
    const label = r => String(cellText(cellRaw(sheet, 'C' + r), sst) || '').trim();
    const startYear = +((cellRaw(sheet, 'E3') || {}).v) || 2026;
    const sections = {};
    for (const T of ['Income', 'Expenses', 'Savings']) {
      let a = 0; for (let r = 6; r < 120; r++) if (label(r) === T) { a = r; break; }
      if (!a) continue; let b = a + 1; while (b < a + 80 && label(b) !== 'Total') b++;
      sections[T] = [a + 1, b - 1];
    }
    for (const ym of Object.keys(plan)) {
      const [y, m] = ym.split('-').map(Number), col = colLet(colNum('E') + 14 * (y - startYear) + (m - 1));
      if (y < startYear || colNum(col) > colNum('FO')) { out.skipped.push(ym); continue; }
      for (const T of Object.keys(plan[ym])) {
        const sec = sections[T]; if (!sec) continue;
        for (const [cat, amt] of Object.entries(plan[ym][T])) {
          let row = 0; for (let r = sec[0]; r <= sec[1]; r++) if (label(r) === String(cat).trim()) { row = r; break; }
          if (!row) {
            for (let r = sec[0]; r <= sec[1]; r++) if (/^Enter .*Category/.test(label(r))) { row = r; break; }
            if (!row) { out.skipped.push(ym + ' ' + cat); continue; }
            const lab = putCell(sheet, 'C' + row, '<is><t xml:space="preserve">' + esc(cat) + '</t></is>', 'inlineStr'); if (lab) sheet = lab;
          }
          const nx = putCell(sheet, col + row, '<v>' + (Math.round(+amt * 100) / 100) + '</v>');
          if (nx) { sheet = nx; out.done++; } else out.skipped.push(ym + ' ' + cat);
        }
      }
    }
    files.set(path, { k: 't', c: sheet });
    return out;
  }

  async function buildWorkbook(JSZip, template, entries, opts) {
    const files = new Map();
    for (const [p, k, c] of template.parts) files.set(p, { k, c });
    const text = p => { const f = files.get(p); if (!f || f.k !== 't') throw new Error('Missing part ' + p); return f.c; };

    // locate the Budget Tracking sheet and its "Tracking" table
    const wb = text('xl/workbook.xml');
    const sheetTag = (wb.match(/<sheet\b[^>]*>/g) || []).find(t => attr(t, 'name') === 'Budget Tracking');
    if (!sheetTag) throw new Error('This workbook has no "Budget Tracking" sheet.');
    const rid = attr(sheetTag, 'r:id');
    const wbRels = text('xl/_rels/workbook.xml.rels');
    const relTag = (wbRels.match(/<Relationship\b[^>]*>/g) || []).find(t => attr(t, 'Id') === rid);
    const sheetPath = resolve('xl/workbook.xml', attr(relTag, 'Target'));
    const sRels = text(relsPath(sheetPath));
    let tablePath = null, table = null;
    for (const t of sRels.match(/<Relationship\b[^>]*>/g) || []) {
      if (!/\/table"/.test(attr(t, 'Type') || '') && !/relationships\/table$/.test(attr(t, 'Type') || '')) continue;
      const p = resolve(sheetPath, attr(t, 'Target'));
      const x = text(p);
      if (/<table\b[^>]*\sname="Tracking"/.test(x)) { tablePath = p; table = x; }
    }
    if (!table) throw new Error('The Tracking table was not found.');
    const ref = attr(table.match(/<table\b[^>]*>/)[0], 'ref');           // e.g. C8:I1681
    const [, c1, r1, c2, r2] = ref.match(/^([A-Z]+)(\d+):([A-Z]+)(\d+)$/);
    if (c1 !== 'C' || (c2 !== 'I' && c2 !== 'J')) throw new Error('Unexpected Tracking table layout (' + ref + ').');
    const head = +r1, end = +r2;

    let sheet = text(sheetPath);
    const rowRe = r => new RegExp('<row r="' + r + '"[^>]*>[\\s\\S]*?</row>|<row r="' + r + '"[^>]*/>');
    // last row that already holds a date
    let lastFilled = head;
    for (let r = end; r > head; r--) {
      const m = sheet.match(rowRe(r));
      if (m && new RegExp('<c r="C' + r + '"[^>]*>\\s*<v>').test(m[0])) { lastFilled = r; break; }
    }
    // template row: the table's last row, for styles and formulas
    const tpl = (sheet.match(rowRe(end)) || sheet.match(rowRe(lastFilled)))[0];
    const cellOf = col => (tpl.match(new RegExp('<c r="' + col + '\\d+"[^>]*?(?:/>|>[\\s\\S]*?</c>)')) || [''])[0];
    const sOf = col => attr(cellOf(col), 's');
    const fH = (cellOf('H').match(/<f\b[^>]*>([\s\S]*?)<\/f>/) || [])[1];
    const fI = (cellOf('I').match(/<f\b[^>]*>([\s\S]*?)<\/f>/) || [])[1];
    const cmH = attr(cellOf('H'), 'cm');
    const sAttr = col => (sOf(col) ? ' s="' + sOf(col) + '"' : '');
    const styleFilled = (sheet.match(rowRe(lastFilled)) || [tpl])[0];
    const sFilled = col => { const m = styleFilled.match(new RegExp('<c r="' + col + '\\d+"[^>]*\\ss="(\\d+)"')); return m ? ' s="' + m[1] + '"' : sAttr(col); };

    const sorted = entries.slice().sort((a, b) => a.d < b.d ? -1 : a.d > b.d ? 1 : (a.at || 0) - (b.at || 0));
    let r = lastFilled;
    const appended = [];
    for (const e of sorted) {
      r++;
      const str = (col, v) => '<c r="' + col + r + '"' + sFilled(col) + ' t="inlineStr"><is><t xml:space="preserve">' + esc(v) + '</t></is></c>';
      let xml = '<row r="' + r + '" spans="3:' + (c2 === 'J' ? 10 : 9) + '">' +
        '<c r="C' + r + '"' + sFilled('C') + '><v>' + serial(e.d) + '</v></c>' +
        str('D', e.type) + str('E', e.cat) +
        '<c r="F' + r + '"' + sFilled('F') + '><v>' + Number(e.amt) + '</v></c>' +
        (e.note ? str('G', e.note) : '<c r="G' + r + '"' + sFilled('G') + '/>') +
        (fH ? '<c r="H' + r + '"' + sFilled('H') + (cmH ? ' cm="' + cmH + '"' : '') + '><f t="array" ref="H' + r + '">' + fH + '</f></c>' : '') +
        (fI ? '<c r="I' + r + '"' + sFilled('I') + '><f>' + fI + '</f></c>' : '') + (c2 === 'J' && e.ref ? str('J', e.ref) : '') + '</row>';
      const existing = sheet.match(rowRe(r));
      if (existing) sheet = sheet.replace(existing[0], xml);
      else appended.push(xml);
    }
    if (appended.length) sheet = sheet.replace('</sheetData>', appended.join('') + '</sheetData>');
    const newEnd = Math.max(end, r);

    // ---- cached values, so Balance and Effective Date show even in viewers that do not recalculate ----
    const files0 = files;                                   // shared strings for existing Type cells
    const sst = sharedStrings(files0.has('xl/sharedStrings.xml') ? files0.get('xl/sharedStrings.xml').c : '');
    const named = n => { const m = wb.match(new RegExp('<definedName name="' + n + '"[^>]*>([^<]*)</definedName>')); return m ? decode(m[1]) : null; };
    const readNamed = n => {
      const ref = named(n); if (!ref) return null;
      const mm = ref.match(/^'?(.*?)'?!\$?([A-Z]+)\$?(\d+)$/); if (!mm) return null;
      const tag = (wb.match(/<sheet\b[^>]*>/g) || []).find(t => decode(attr(t, 'name') || '') === mm[1]); if (!tag) return null;
      const rt = (wbRels.match(/<Relationship\b[^>]*>/g) || []).find(t => attr(t, 'Id') === attr(tag, 'r:id')); if (!rt) return null;
      const p = resolve('xl/workbook.xml', attr(rt, 'Target'));
      const x = files.get(p); return x && x.k === 't' ? cellText(cellRaw(x.c, mm[2] + mm[3]), sst) : null;
    };
    const lateOn = String(readNamed('shift_late_income_status') || '').trim().toLowerCase() === 'active';
    const lateDay = +readNamed('shift_late_income_starting_day') || 32;
    const rowsData = [];
    for (let rr = head + 1; rr <= newEnd; rr++) {
      const c = cellRaw(sheet, 'C' + rr); if (!c || c.v === null) continue;
      const type = cellText(cellRaw(sheet, 'D' + rr), sst), f = cellRaw(sheet, 'F' + rr);
      rowsData.push({ r: rr, date: +c.v, type, amt: f && f.v !== null ? +f.v : 0 });
    }
    const signed = x => (x.type === 'Income' ? 1 : -1) * (isNaN(x.amt) ? 0 : x.amt);
    const byDate = rowsData.slice().sort((a, b) => a.date - b.date);
    const balAt = new Map(); let run = 0;
    for (let i = 0; i < byDate.length; i++) { run += signed(byDate[i]); if (i === byDate.length - 1 || byDate[i + 1].date !== byDate[i].date) balAt.set(byDate[i].date, run); }
    const bal = new Map(rowsData.map(x => [x.r, balAt.get(x.date)]));
    const newRows = new Set(); for (let k = lastFilled + 1; k <= r; k++) newRows.add(k);
    const eff = new Map(rowsData.filter(x => newRows.has(x.r)).map(x => {
      const [y, m, d] = fromSerial(x.date);
      return [x.r, x.type === 'Income' && lateOn && d >= lateDay ? toSerial(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1) : x.date];
    }));
    sheet = sheet.replace(/<c r="([HI])(\d+)"([^>]*?)>(<f\b[^>]*>[\s\S]*?<\/f>)(?:<v>[^<]*<\/v>)?<\/c>/g, (m0, col, rowNo, at, f) => {
      const rn = +rowNo; let v;
      if (col === 'H' && bal.has(rn)) v = bal.get(rn);
      else if (col === 'I' && eff.has(rn)) v = eff.get(rn);
      else return m0;
      at = at.replace(/\st="[^"]*"/, '');
      return '<c r="' + col + rowNo + '"' + at + '>' + f + '<v>' + (Math.round(v * 100) / 100) + '</v></c>';
    });
    if (newEnd !== end) {
      const tail = sheet.indexOf('</sheetData>');
      let after = sheet.slice(tail);
      after = after.replace(new RegExp('([A-Z]+\\d+:[A-Z]+)' + end + '(?=[\\s"<])', 'g'), '$1' + newEnd);
      sheet = sheet.slice(0, tail) + after;
      sheet = sheet.replace(/<dimension ref="([A-Z]+\d+):([A-Z]+)\d+"\/>/, (m, a, b) => '<dimension ref="' + a + ':' + b + newEnd + '"/>');
      table = table.split('C' + head + ':' + c2 + end).join('C' + head + ':' + c2 + newEnd);
      files.set(tablePath, { k: 't', c: table });
    }
    files.set(sheetPath, { k: 't', c: sheet });

    const planRes = applyPlan(files, wb, wbRels, opts && opts.plan);
    // make Excel recalculate everything on open; drop the stale calculation chain
    let wbx = wb;
    if (/<calcPr\b/.test(wbx)) wbx = wbx.replace(/<calcPr\b([^>]*?)\s*\/>/, (m, a) => '<calcPr' + a.replace(/\sfullCalcOnLoad="[^"]*"/, '') + ' fullCalcOnLoad="1"/>');
    files.set('xl/workbook.xml', { k: 't', c: wbx });
    if (files.has('xl/calcChain.xml')) {
      files.delete('xl/calcChain.xml');
      files.set('xl/_rels/workbook.xml.rels', { k: 't', c: text('xl/_rels/workbook.xml.rels').replace(/<Relationship\b[^>]*calcChain[^>]*\/>/, '') });
      files.set('[Content_Types].xml', { k: 't', c: text('[Content_Types].xml').replace(/<Override\b[^>]*calcChain[^>]*\/>/, '') });
    }

    const zip = new JSZip();
    const order = ['[Content_Types].xml', ...[...files.keys()].filter(p => p !== '[Content_Types].xml')];
    for (const p of order) {
      const f = files.get(p);
      if (!f) continue;
      if (f.k === 't') zip.file(p, f.c); else zip.file(p, f.c, { base64: true });
    }
    const out = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE', compressionOptions: { level: 6 } });
    return { bytes: out, rows: sorted.length, firstRow: lastFilled + 1, lastRow: r, planned: planRes.done, planSkipped: planRes.skipped };
  }

  async function templateFromXlsx(JSZip, arrayBuffer, name) {
    const zip = await JSZip.loadAsync(arrayBuffer);
    const parts = [];
    for (const p of Object.keys(zip.files)) {
      const f = zip.files[p];
      if (f.dir) continue;
      const u8 = await f.async('uint8array');
      let txt = null;
      if (/\.(xml|rels)$/i.test(p)) { try { txt = new TextDecoder('utf-8', { fatal: true }).decode(u8); } catch (e) { txt = null; } }
      if (txt !== null) parts.push([p, 't', txt]);
      else parts.push([p, 'b', await f.async('base64')]);
    }
    const t = { name, parts };
    // validate
    const wb = (parts.find(x => x[0] === 'xl/workbook.xml') || [])[2] || '';
    if (!/name="Budget Tracking"/.test(wb)) throw new Error('That file has no "Budget Tracking" sheet, so it is not the family workbook.');
    return t;
  }

  const api = { buildWorkbook, templateFromXlsx };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.KibubuXlsx = api;
})(typeof self !== 'undefined' ? self : this);
