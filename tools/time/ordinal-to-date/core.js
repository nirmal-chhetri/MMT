(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ordinal-to-date"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m1) { return new Date(utcMs(y, m1, 0)).getUTCDate(); }
  function fmtIso(ms) { const d = new Date(ms); return `${String(d.getUTCFullYear()).padStart(4,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`; }
  function parseIsoDate(s, lbl = 'Date') {
    const t = s.trim(), m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!m) throw new Error(`${lbl} must use YYYY-MM-DD format.`);
    const y = +m[1], mo = +m[2], d = +m[3], ms = utcMs(y, mo - 1, d), c = new Date(ms);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) throw new Error(`${lbl} ("${t}") is not a valid calendar date.`);
    return { y, mo, d, ms, dow: c.getUTCDay() };
  }
  function ordinalToDate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{4})[-,\s]+(\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Use "YYYY-DDD" or "YYYY, DDD" (e.g., 2024-061).');
    const y = +m[1], doy = +m[2], maxD = isLeap(y) ? 366 : 365;
    if (doy < 1 || doy > maxD) throw new Error(`Day of year for ${y} must be 1–${maxD}.`);
    const ms = utcMs(y, 0, doy);
    return { ordinal: `${String(y).padStart(4,'0')}-${String(doy).padStart(3,'0')}`, date: fmtIso(ms), isLeapYear: isLeap(y) };
  }
  function run(input, mode = 'Summary') { const r = ordinalToDate(input); return mode === 'Date only' ? r.date : `Ordinal  : ${r.ordinal}\nCalendar : ${r.date}\nLeap year: ${r.isLeapYear ? 'Yes (366d)' : 'No (365d)'}`; }
  return { MAX_INPUT_BYTES, ordinalToDate, run, panelConfig: { sample: '2024-061', modes: ['Summary', 'Date only'], code: true, placeholder: 'YYYY-DDD (e.g., 2024-061 or 2026-100)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
