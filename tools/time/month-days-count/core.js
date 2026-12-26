(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["month-days-count"] = factory();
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
  function countMonthDays(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{4})[-/](\d{1,2})$/.exec(input.trim());
    if (!m) throw new Error('Use "YYYY-MM" format (e.g., 2024-02 or 2026-07).');
    const y = +m[1], mo = +m[2];
    if (mo < 1 || mo > 12) throw new Error('Month must be 1–12.');
    const days = daysInMonth(y, mo);
    let weekdays = 0, weekends = 0;
    for (let d = 1; d <= days; d++) { const dow = new Date(utcMs(y, mo - 1, d)).getUTCDay(); if (dow === 0 || dow === 6) weekends++; else weekdays++; }
    return { month: `${String(y).padStart(4,'0')}-${String(mo).padStart(2,'0')}`, days, weekdays, weekends, firstDay: fmtIso(utcMs(y, mo - 1, 1)), lastDay: fmtIso(utcMs(y, mo - 1, days)) };
  }
  function run(input, mode = 'Summary') { const r = countMonthDays(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `Month    : ${r.month}\nDays     : ${r.days} (${r.firstDay} to ${r.lastDay})\nWeekdays : ${r.weekdays} Mon–Fri · ${r.weekends} Sat–Sun`; }
  return { MAX_INPUT_BYTES, countMonthDays, run, panelConfig: { sample: '2024-02', modes: ['Summary', 'JSON'], code: true, placeholder: 'YYYY-MM (e.g., 2024-02 or 2026-07)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
