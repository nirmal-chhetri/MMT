(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["countdown-days"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const MS_PER_DAY = 86400000;
  function utcMs(y, m0, d) { const dt = new Date(0); dt.setUTCFullYear(y, m0, d); return dt.getTime(); }
  function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }
  function daysInMonth(y, m1) { return new Date(utcMs(y, m1, 0)).getUTCDate(); }
  function fmtIso(ms) {
    const d = new Date(ms);
    return `${String(d.getUTCFullYear()).padStart(4,'0')}-${String(d.getUTCMonth()+1).padStart(2,'0')}-${String(d.getUTCDate()).padStart(2,'0')}`;
  }
  function parseIsoDate(s, label = 'Date') {
    const t = s.trim();
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(t);
    if (!m) throw new Error(`${label} must use YYYY-MM-DD format.`);
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const ms = utcMs(y, mo - 1, d), c = new Date(ms);
    if (c.getUTCFullYear() !== y || c.getUTCMonth() !== mo - 1 || c.getUTCDate() !== d) {
      throw new Error(`${label} ("${t}") is not a valid calendar date.`);
    }
    return { y, mo, d, ms, dow: c.getUTCDay() };
  }
  function countdownDays(input, todayIso) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/,|\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Enter target "YYYY-MM-DD" or "target, from" (e.g., 2027-01-01, 2026-06-15).');
    const target = parseIsoDate(parts[0], 'Target date');
    const nowUtc = new Date();
    const fallbackToday = todayIso || fmtIso(utcMs(nowUtc.getUTCFullYear(), nowUtc.getUTCMonth(), nowUtc.getUTCDate()));
    const from = parseIsoDate(parts[1] || fallbackToday, 'Reference date');
    const deltaDays = Math.round((target.ms - from.ms) / MS_PER_DAY);
    const abs = Math.abs(deltaDays);
    const status = deltaDays > 0 ? `${deltaDays} day(s) remaining` : deltaDays < 0 ? `${abs} day(s) ago` : 'Target date is today (0 days)';
    return {
      targetDate: fmtIso(target.ms),
      referenceDate: fmtIso(from.ms),
      deltaDays,
      weeks: Math.floor(abs / 7),
      remainderDays: abs % 7,
      totalHours: abs * 24,
      totalMinutes: abs * 1440,
      status
    };
  }
  function run(input, mode = 'Countdown') {
    const r = countdownDays(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Target    : ${r.targetDate}`,
      `Reference : ${r.referenceDate}`,
      `Status    : ${r.status}`,
      `Breakdown : ${r.weeks} week(s), ${r.remainderDays} day(s)`,
      `Equivalent: ${r.totalHours.toLocaleString()} hours · ${r.totalMinutes.toLocaleString()} minutes`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, countdownDays, run, panelConfig: {
    sample: '2027-01-01, 2026-07-04', modes: ['Countdown', 'JSON'], code: true,
    placeholder: 'Target YYYY-MM-DD (optional: , reference YYYY-MM-DD)…', limitText: 'Up to 256 bytes · UTC exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
