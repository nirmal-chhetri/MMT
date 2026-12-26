(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["iso-week-to-date"] = factory();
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
  function isoWeeksInYear(y) { const d = new Date(utcMs(y, 0, 1)).getUTCDay(); return (d === 4 || (isLeap(y) && d === 3)) ? 53 : 52; }
  function isoWeekToDate(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{4})-?W(\d{2})(?:-?([1-7]))?$/i.exec(input.trim());
    if (!m) throw new Error('Use ISO week format YYYY-Www or YYYY-Www-D (e.g., 2026-W01-1).');
    const y = +m[1], w = +m[2], d = m[3] ? +m[3] : 1, maxW = isoWeeksInYear(y);
    if (w < 1 || w > maxW) throw new Error(`Year ${y} has ${maxW} ISO weeks (W01–W${maxW}).`);
    const jan4 = new Date(utcMs(y, 0, 4));
    const jan4IsoDow = jan4.getUTCDay() === 0 ? 7 : jan4.getUTCDay();
    const week1MonMs = jan4.getTime() - (jan4IsoDow - 1) * MS_PER_DAY;
    const monMs = week1MonMs + (w - 1) * 7 * MS_PER_DAY;
    const targetMs = monMs + (d - 1) * MS_PER_DAY;
    return { isoWeek: `${String(y).padStart(4,'0')}-W${String(w).padStart(2,'0')}-${d}`, date: fmtIso(targetMs), weekStartMonday: fmtIso(monMs), weekEndSunday: fmtIso(monMs + 6 * MS_PER_DAY) };
  }
  function run(input, mode = 'Summary') { const r = isoWeekToDate(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `ISO week : ${r.isoWeek}\nDate     : ${r.date}\nMon–Sun  : ${r.weekStartMonday} to ${r.weekEndSunday}`; }
  return { MAX_INPUT_BYTES, isoWeekToDate, run, panelConfig: { sample: '2026-W01-1', modes: ['Summary', 'JSON'], code: true, placeholder: 'e.g., 2026-W01-1 or 2026-W53-4…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
