(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["day-of-week"] = factory();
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
  const DAYS = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  const ord = n => n + (n === 1 ? 'st' : n === 2 ? 'nd' : n === 3 ? 'rd' : 'th');
  function inspectDayOfWeek(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const d = parseIsoDate(input, 'Date');
    const isoDow = d.dow === 0 ? 7 : d.dow;
    const totalDaysInYear = isLeap(d.y) ? 366 : 365;
    const doy = Math.round((d.ms - utcMs(d.y, 0, 1)) / MS_PER_DAY) + 1;
    const nth = Math.floor((d.d - 1) / 7) + 1;
    const isLastInMonth = d.d + 7 > daysInMonth(d.y, d.mo);
    return {
      date: fmtIso(d.ms),
      weekday: DAYS[d.dow],
      shortWeekday: DAYS[d.dow].slice(0, 3),
      isoWeekday: isoDow,
      isWeekend: isoDow >= 6,
      dayOfYear: doy,
      daysRemainingInYear: totalDaysInYear - doy,
      nthInMonth: `${ord(nth)} ${DAYS[d.dow]} of ${MONTHS[d.mo - 1]} ${d.y}`,
      isLastInMonth
    };
  }
  function run(input, mode = 'Inspect') {
    const r = inspectDayOfWeek(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Date          : ${r.date}`,
      `Weekday       : ${r.weekday} (ISO ${r.isoWeekday}/7 · ${r.isWeekend ? 'Weekend' : 'Weekday'})`,
      `Month position: ${r.nthInMonth}${r.isLastInMonth ? ' (last in month)' : ''}`,
      `Day of year   : Day ${r.dayOfYear} (${r.daysRemainingInYear} day(s) remaining)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectDayOfWeek, run, panelConfig: {
    sample: '2026-07-04', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Enter date as YYYY-MM-DD (years 0000–9999)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
