(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["year-progress-pct"] = factory();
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
  function calcYearProgress(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const now = new Date();
    const s = input.trim() || fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    const d = parseIsoDate(s, 'Date');
    const total = isLeap(d.y) ? 366 : 365;
    const elapsed = Math.round((d.ms - utcMs(d.y, 0, 1)) / MS_PER_DAY) + 1;
    const pct = Number(((elapsed / total) * 100).toFixed(2));
    const filled = Math.round((pct / 100) * 20);
    const bar = '[' + '#'.repeat(filled) + '-'.repeat(20 - filled) + ']';
    return { date: fmtIso(d.ms), year: d.y, dayOfYear: elapsed, totalDays: total, daysRemaining: total - elapsed, percentComplete: pct, bar };
  }
  function run(input, mode = 'Progress') { const r = calcYearProgress(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `${r.year} Progress: ${r.bar} ${r.percentComplete}%\nDate         : ${r.date} (day ${r.dayOfYear}/${r.totalDays})\nRemaining    : ${r.daysRemaining} day(s)`; }
  return { MAX_INPUT_BYTES, calcYearProgress, run, panelConfig: { sample: '2026-07-02', modes: ['Progress', 'JSON'], code: true, placeholder: 'YYYY-MM-DD (leave blank for UTC today)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
