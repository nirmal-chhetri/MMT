(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["weekend-days-count"] = factory();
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
  function countWeekends(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\r\n]+|\s+to\s+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Provide "startDate, endDate" (e.g., 2026-01-01, 2026-12-31).');
    let a = parseIsoDate(parts[0], 'Start'), b = parseIsoDate(parts[1], 'End');
    if (a.ms > b.ms) [a, b] = [b, a];
    const total = Math.round((b.ms - a.ms) / MS_PER_DAY) + 1;
    const fullWeeks = Math.floor(total / 7), rem = total % 7;
    let sat = fullWeeks, sun = fullWeeks;
    for (let i = 0; i < rem; i++) { const dow = (a.dow + i) % 7; if (dow === 6) sat++; if (dow === 0) sun++; }
    const weekendDays = sat + sun, weekdays = total - weekendDays;
    return { start: fmtIso(a.ms), end: fmtIso(b.ms), totalDaysInclusive: total, saturdays: sat, sundays: sun, weekendDays, weekdays };
  }
  function run(input, mode = 'Summary') { const r = countWeekends(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `Range (incl.): ${r.start} to ${r.end} (${r.totalDaysInclusive} days)\nWeekends     : ${r.weekendDays} (${r.saturdays} Sat + ${r.sundays} Sun)\nWeekdays     : ${r.weekdays} Mon–Fri`; }
  return { MAX_INPUT_BYTES, countWeekends, run, panelConfig: { sample: '2026-01-01, 2026-12-31', modes: ['Summary', 'JSON'], code: true, placeholder: 'YYYY-MM-DD, YYYY-MM-DD…', limitText: 'Up to 256 bytes · O(1) exact', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
