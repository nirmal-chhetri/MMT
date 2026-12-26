(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["iso8601-validator"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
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
  function isoWeeksInYear(y) {
    const jan1Dow = new Date(utcMs(y, 0, 1)).getUTCDay();
    return (jan1Dow === 4 || (isLeap(y) && jan1Dow === 3)) ? 53 : 52;
  }
  function validateIso8601(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,024 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter an ISO 8601 date, datetime, week date, ordinal date, or duration.');
    // 1. Duration
    const durRe = /^([+-])?P(?:(\d+)W|(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:[.,]\d+)?)S)?)?)$/;
    if (s.startsWith('P') || s.startsWith('+P') || s.startsWith('-P')) {
      const m = durRe.exec(s);
      const hasPart = m && m.slice(2).some(Boolean);
      if (!m || !hasPart || s.endsWith('T')) {
        return { valid: false, input: s, kind: 'Duration', reason: 'Malformed ISO 8601 duration (requires at least one unit and no bare trailing T).' };
      }
      return { valid: true, input: s, kind: 'ISO 8601 Duration', details: { sign: m[1] || '+', weeks: m[2]||null, years: m[3]||null, months: m[4]||null, days: m[5]||null, hours: m[6]||null, minutes: m[7]||null, seconds: m[8]||null } };
    }
    // 2. Week date YYYY-Www[-D]
    const wkRe = /^(\d{4})-W(\d{2})(?:-(\d))?$/;
    if (wkRe.test(s)) {
      const [, ys, ws, ds] = wkRe.exec(s);
      const y = Number(ys), w = Number(ws), maxW = isoWeeksInYear(y), d = ds ? Number(ds) : null;
      if (w < 1 || w > maxW) return { valid: false, input: s, kind: 'Week date', reason: `Year ${y} has only ${maxW} ISO weeks (W01–W${maxW}).` };
      if (d !== null && (d < 1 || d > 7)) return { valid: false, input: s, kind: 'Week date', reason: 'ISO weekday must be 1 (Mon) through 7 (Sun).' };
      return { valid: true, input: s, kind: 'ISO 8601 Week Date', details: { weekYear: y, week: w, maxWeeksInYear: maxW, weekday: d } };
    }
    // 3. Ordinal date YYYY-DDD
    const ordRe = /^(\d{4})-(\d{3})$/;
    if (ordRe.test(s)) {
      const [, ys, ds] = ordRe.exec(s);
      const y = Number(ys), doy = Number(ds), maxD = isLeap(y) ? 366 : 365;
      if (doy < 1 || doy > maxD) return { valid: false, input: s, kind: 'Ordinal date', reason: `Day of year must be 001–${maxD} for ${y}.` };
      return { valid: true, input: s, kind: 'ISO 8601 Ordinal Date', details: { year: y, dayOfYear: doy, calendarDate: fmtIso(utcMs(y, 0, doy)) } };
    }
    // 4. Calendar date or DateTime
    const dtRe = /^(\d{4}-\d{2}-\d{2})(?:[Tt](\d{2}):(\d{2})(?::(\d{2})(?:\.(\d{1,9}))?)?(Z|z|[+-](\d{2}):(\d{2}))?)?$/;
    const dm = dtRe.exec(s);
    if (!dm) return { valid: false, input: s, kind: 'Unknown', reason: 'Does not match ISO 8601 calendar date, datetime, week date, ordinal date, or duration syntax.' };
    try { parseIsoDate(dm[1], 'Date'); } catch (e) { return { valid: false, input: s, kind: 'Calendar date', reason: e.message }; }
    if (dm[2] === undefined) return { valid: true, input: s, kind: 'ISO 8601 Calendar Date', details: { date: dm[1] } };
    const hh = Number(dm[2]), mm = Number(dm[3]), ss = dm[4] !== undefined ? Number(dm[4]) : 0;
    if (hh > 23 || mm > 59 || ss > 59) return { valid: false, input: s, kind: 'DateTime', reason: 'Time component out of bounds (hours 00–23, min/sec 00–59).' };
    if (dm[7] !== undefined && (Number(dm[7]) > 23 || Number(dm[8]) > 59)) {
      return { valid: false, input: s, kind: 'DateTime', reason: 'Timezone offset out of bounds (±00:00 to ±23:59).' };
    }
    return { valid: true, input: s, kind: dm[6] ? 'ISO 8601 DateTime (RFC 3339)' : 'ISO 8601 Local DateTime', details: { date: dm[1], time: `${dm[2]}:${dm[3]}${dm[4] ? ':' + dm[4] : ''}`, timezone: dm[6] || 'Local (unspecified)' } };
  }
  function run(input, mode = 'Validate') {
    const r = validateIso8601(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Valid  : ${r.valid ? 'YES' : 'NO'}`,
      `Format : ${r.kind}`,
      r.valid ? `Details: ${JSON.stringify(r.details)}` : `Reason : ${r.reason}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, isoWeeksInYear, validateIso8601, run, panelConfig: {
    sample: '2026-07-04T14:30:00+05:30', modes: ['Validate', 'JSON'], code: true,
    placeholder: 'e.g., 2026-07-04T14:30:00Z, 2026-W53-4, 2024-366, or P2Y3MT4H…', limitText: 'Up to 1,024 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
