(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["countdown-workdays"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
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
  function countWorkdaysRemaining(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
    const parts = input.trim().split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (!parts.length) throw new Error('Enter "deadline[, startDate[, holiday1...]]" (YYYY-MM-DD).');
    const target = parseIsoDate(parts[0], 'Deadline');
    const now = new Date();
    const start = parts[1] ? parseIsoDate(parts[1], 'Start date') : parseIsoDate(fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), 'Start date');
    const holidays = new Set(parts.slice(2).map(h => fmtIso(parseIsoDate(h, 'Holiday').ms)));
    const sign = target.ms >= start.ms ? 1 : -1;
    const lo = Math.min(start.ms, target.ms), hi = Math.max(start.ms, target.ms);
    const span = Math.round((hi - lo) / MS_PER_DAY);
    if (span > 36500) throw new Error('Span cannot exceed 100 years.');
    let workdays = 0, skippedHolidays = 0;
    for (let ms = lo + MS_PER_DAY; ms <= hi; ms += MS_PER_DAY) {
      const dow = new Date(ms).getUTCDay();
      if (dow === 0 || dow === 6) continue;
      if (holidays.has(fmtIso(ms))) { skippedHolidays++; continue; }
      workdays++;
    }
    return { start: fmtIso(start.ms), deadline: fmtIso(target.ms), calendarDays: sign * span, workdays: sign * workdays, skippedHolidays };
  }
  function run(input, mode = 'Summary') { const r = countWorkdaysRemaining(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `From → To    : ${r.start} → ${r.deadline}\nWorkdays     : ${r.workdays} Mon–Fri (${r.skippedHolidays} holiday(s) excluded)\nCalendar days: ${r.calendarDays}`; }
  return { MAX_INPUT_BYTES, countWorkdaysRemaining, run, panelConfig: { sample: '2026-07-10, 2026-07-01, 2026-07-03', modes: ['Summary', 'JSON'], code: true, placeholder: 'deadline, startDate[, holiday1, holiday2…]', limitText: 'Up to 2,048 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
