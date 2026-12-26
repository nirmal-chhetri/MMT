(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["excel-serial-date"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function fmtIsoDate(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCFullYear()).padStart(4,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }
  function parseIsoDateTime(s) {
    const t = s.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,3}))?)?(Z|[+-]\d{2}:?\d{2})?)?$/i.exec(t);
    if (!m) throw new Error('Enter an ISO-8601 UTC date/time (e.g., 2026-06-15T12:00:00Z).');
    const y = +m[1], mo = +m[2], d = +m[3], hh = m[4] ? +m[4] : 0, mm = m[5] ? +m[5] : 0, ss = m[6] ? +m[6] : 0;
    const msPart = m[7] ? Number(m[7].padEnd(3, '0')) : 0;
    if (hh > 23 || mm > 59 || ss > 59) throw new Error('Time component out of bounds.');
    const base = utcMs(y, mo - 1, d), ck = new Date(base);
    if (ck.getUTCFullYear() !== y || ck.getUTCMonth() !== mo - 1 || ck.getUTCDate() !== d) throw new Error('Invalid calendar date.');
    let offsetMs = 0;
    if (m[8] && m[8].toUpperCase() !== 'Z') {
      const om = /^([+-])(\d{2}):?(\d{2})$/.exec(m[8]);
      const oh = +om[2], omin = +om[3];
      if (oh > 23 || omin > 59) throw new Error('Invalid timezone offset.');
      offsetMs = (om[1] === '+' ? 1 : -1) * (oh * 60 + omin) * 60000;
    }
    return base + ((hh * 3600 + mm * 60 + ss) * 1000 + msPart) - offsetMs;
  }
  const EPOCH_1900_ADJ = Date.UTC(1899, 11, 30); // Accounts for Lotus 1-2-3 1900-02-29 bug
  const EPOCH_1900_PRE = Date.UTC(1899, 11, 31);
  const EPOCH_1904 = Date.UTC(1904, 0, 1);
  function convertExcelSerial(input, mode = '1900 system (Windows)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const is1904 = mode === '1904 system (Mac)';
    if (/^\d{4}-\d{2}-\d{2}/.test(s)) {
      const ms = parseIsoDateTime(s);
      let serial;
      if (is1904) {
        serial = (ms - EPOCH_1904) / MS_PER_DAY;
        if (serial < 0) throw new Error('Date is before the 1904-01-01 Excel Mac epoch.');
      } else {
        if (ms < Date.UTC(1900, 0, 1)) throw new Error('Date is before the 1900-01-01 Excel epoch.');
        serial = ms < Date.UTC(1900, 2, 1) ? (ms - EPOCH_1900_PRE) / MS_PER_DAY : (ms - EPOCH_1900_ADJ) / MS_PER_DAY;
      }
      return { system: is1904 ? '1904' : '1900', serial: Number(serial.toFixed(6)), isoUtc: new Date(ms).toISOString(), dateOnly: fmtIsoDate(ms) };
    }
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Enter an Excel serial number (e.g., 46023) or YYYY-MM-DD date.');
    const serial = Number(s);
    if (!Number.isFinite(serial) || serial < (is1904 ? 0 : 1) || serial > 2958465.99999) throw new Error('Excel serial out of supported range.');
    if (!is1904 && Math.floor(serial) === 60) {
      return { system: '1900', serial, isoUtc: '1900-02-29 (Excel/Lotus 1-2-3 non-existent leap day bug)', dateOnly: '1900-02-29*' };
    }
    const base = is1904 ? EPOCH_1904 : (serial < 60 ? EPOCH_1900_PRE : EPOCH_1900_ADJ);
    const ms = Math.round(base + serial * MS_PER_DAY);
    return { system: is1904 ? '1904' : '1900', serial, isoUtc: new Date(ms).toISOString(), dateOnly: fmtIsoDate(ms) };
  }
  function run(input, mode = '1900 system (Windows)') {
    const r = convertExcelSerial(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`System      : Excel ${r.system} date system`, `Serial value: ${r.serial}`, `ISO-8601 UTC: ${r.isoUtc}`, `Calendar    : ${r.dateOnly}`].join('\n');
  }
  return { MAX_INPUT_BYTES, convertExcelSerial, run, panelConfig: {
    sample: '46023.5', modes: ['1900 system (Windows)', '1904 system (Mac)', 'JSON'], code: true,
    placeholder: 'Excel serial (46023.5) or YYYY-MM-DD (2026-01-01)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
