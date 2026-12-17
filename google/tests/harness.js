// Minimal Apps Script runtime mocks to unit-test google/Code.gs with Node.
const fs = require('fs');
const vm = require('vm');

function makeRuntime(options = {}) {
  const state = { mails: [], fetches: [], drive: {}, toasts: [], triggers: [], props: {}, sheets: {}, order: [] };
  const tz = 'Asia/Kolkata';

  function fmt(date, zone, pattern) {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {
      timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false
    }).formatToParts(date).map(p => [p.type, p.value]));
    const hour = parts.hour === '24' ? '00' : parts.hour;
    return pattern.replace('yyyy', parts.year).replace('MM', parts.month).replace('dd', parts.day)
      .replace('HH', hour).replace('mm', parts.minute).replace(/^H$/, String(parseInt(hour, 10)));
  }

  function makeRange(sheet, r, c, nr = 1, nc = 1) {
    const range = {
      setValues(values) { values.forEach((row, i) => row.forEach((v, j) => sheet._set(r + i, c + j, v))); return range; },
      setValue(v) { sheet._set(r, c, v); return range; },
      getValue() { return sheet._get(r, c); },
      setFontWeight() { return range; }, setBackground() { return range; }, setDataValidation() { return range; }
    };
    return range;
  }
  function makeSheet(name) {
    const sheet = {
      _name: name, _rows: [],
      _set(r, c, v) { while (this._rows.length < r) this._rows.push([]); const row = this._rows[r - 1]; while (row.length < c) row.push(''); row[c - 1] = v; },
      _get(r, c) { return ((this._rows[r - 1] || [])[c - 1]) ?? ''; },
      getRange(r, c, nr, nc) { return makeRange(sheet, r, c, nr, nc); },
      getDataRange() {
        const width = Math.max(1, ...sheet._rows.map(r => r.length));
        return { getValues: () => sheet._rows.map(r => Array.from({ length: width }, (_, i) => r[i] ?? '')) };
      },
      appendRow(values) { sheet._rows.push(values.slice()); },
      setFrozenRows() {}, setColumnWidth() {}, hideColumns() {}
    };
    return sheet;
  }
  const ss = {
    getSheetByName: n => state.sheets[n] || null,
    insertSheet(n) { state.sheets[n] = makeSheet(n); return state.sheets[n]; },
    getSpreadsheetTimeZone: () => tz,
    getUrl: () => 'https://docs.google.com/spreadsheets/d/TEST/edit',
    toast: (m) => state.toasts.push(m)
  };
  const chain = new Proxy({}, { get: (t, k) => (k === 'build' ? () => ({}) : () => chain) });

  function blob(bytes, type, name) {
    const b = {
      _bytes: Array.from(bytes), _type: type, _name: name,
      getBytes: () => b._bytes, getContentType: () => b._type, getName: () => b._name,
      setName(n) { b._name = n; return b; },
      getAs(t) { return blob(Buffer.from('%PDF-1.4 fake ' + Buffer.from(b._bytes).toString('utf8').length), t, b._name); },
      getDataAsString: () => Buffer.from(b._bytes).toString('utf8')
    };
    return b;
  }
  function response(code, textBody, bytes) {
    return { getResponseCode: () => code, getContentText: () => textBody,
             getBlob: () => blob(bytes || Buffer.from(textBody), 'application/pdf', 'download') };
  }

  const g = {
    console,
    SpreadsheetApp: { getActive: () => ss, flush() {}, getUi: () => chain, newDataValidation: () => chain },
    PropertiesService: { getUserProperties: () => ({
      getProperty: k => (k in state.props ? state.props[k] : null),
      setProperty: (k, v) => { state.props[k] = String(v); },
      deleteProperty: k => { delete state.props[k]; }
    }) },
    Utilities: {
      formatDate: fmt,
      base64Decode: s => Array.from(Buffer.from(s, 'base64')),
      newBlob: (data, type, name) => blob(typeof data === 'string' ? Buffer.from(data, 'utf8') : data, type, name),
      getUuid: () => 'uuid-' + Math.random().toString(16).slice(2)
    },
    UrlFetchApp: { fetch(url, opts = {}) {
      state.fetches.push({ url, opts });
      if (url.startsWith('https://www.googleapis.com/upload/drive/')) {
        const id = 'file' + (Object.keys(state.drive).length + 1);
        state.drive[id] = opts.payload;
        return response(200, JSON.stringify({ id }));
      }
      if (url.startsWith('https://www.googleapis.com/drive/v3/files?')) return response(200, JSON.stringify({ id: 'folder1' }));
      const media = /drive\/v3\/files\/([^?]+)\?alt=media/.exec(url);
      if (media) return state.drive[media[1]] ? response(200, '', Buffer.from('%PDF-1.4 cv')) : response(404, 'missing');
      return (options.route || (() => response(404, 'not found')))(url, opts, response);
    } },
    MailApp: { sendEmail(to, subject, body, opts) { state.mails.push({ to, subject, body, opts }); } },
    Session: { getEffectiveUser: () => ({ getEmail: () => 'friend@gmail.com' }) },
    ScriptApp: {
      getProjectTriggers: () => state.triggers.map(h => ({ getHandlerFunction: () => h })),
      newTrigger: h => ({ timeBased: () => ({ everyMinutes: () => ({ create: () => state.triggers.push(h) }) }) }),
      getOAuthToken: () => 'oauth-token'
    },
    LockService: { getUserLock: () => ({ tryLock: () => true, releaseLock() {} }) },
    HtmlService: chain
  };
  const context = vm.createContext(g);
  vm.runInContext(fs.readFileSync(options.code, 'utf8'), context, { filename: 'Code.gs' });
  return { ctx: context, state, response };
}
module.exports = { makeRuntime };
