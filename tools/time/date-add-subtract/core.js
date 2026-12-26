(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["date-add-subtract"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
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
  function addDateOffset(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const parts = input.trim().split(/,|\r?\n/).map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) throw new Error('Use "YYYY-MM-DD, +1y -2m +3w +4d" (e.g., 2026-01-31, +1m).');
    const base = parseIsoDate(parts[0], 'Start date');
    const expr = parts.slice(1).join(' ');
    const tokRe = /([+-]?\d+)\s*(y|yr|yrs|year|years|m|mo|mos|month|months|w|wk|wks|week|weeks|d|day|days)\b/gi;
    let yOff = 0, mOff = 0, wOff = 0, dOff = 0, matched = 0, leftover = expr;
    let m;
    while ((m = tokRe.exec(expr)) !== null) {
      matched++;
      const n = Number(m[1]), u = m[2][0].toLowerCase();
      if (Math.abs(n) > 100000) throw new Error('Offset magnitude is too large (max ±100,000).');
      if (u === 'y') yOff += n;
      else if (u === 'm') mOff += n;
      else if (u === 'w') wOff += n;
      else dOff += n;
      leftover = leftover.replace(m[0], '');
    }
    if (!matched || leftover.replace(/[\s,;]+/g, '')) {
      throw new Error('Offset must use signed units like +1y, -2m, +3w, +10d.');
    }
    const totalMonths = (base.y * 12 + (base.mo - 1)) + yOff * 12 + mOff;
    const ny = Math.floor(totalMonths / 12);
    const nm0 = ((totalMonths % 12) + 12) % 12;
    if (ny < 0 || ny > 9999) throw new Error('Resulting year must stay within 0000–9999.');
    const clampedDay = Math.min(base.d, daysInMonth(ny, nm0 + 1));
    const afterYmMs = utcMs(ny, nm0, clampedDay);
    const finalMs = afterYmMs + (wOff * 7 + dOff) * MS_PER_DAY;
    const fd = new Date(finalMs);
    const fy = fd.getUTCFullYear();
    if (fy < 0 || fy > 9999) throw new Error('Resulting date falls outside 0000–9999.');
    return {
      startDate: fmtIso(base.ms),
      offset: { years: yOff, months: mOff, weeks: wOff, days: dOff },
      resultDate: fmtIso(finalMs),
      weekday: DAYS[fd.getUTCDay()],
      totalDaysDelta: Math.round((finalMs - base.ms) / MS_PER_DAY)
    };
  }
  function run(input, mode = 'Result') {
    const r = addDateOffset(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const sign = r.totalDaysDelta >= 0 ? '+' : '';
    return [
      `Start date : ${r.startDate}`,
      `Result date: ${r.resultDate} (${r.weekday})`,
      `Total delta: ${sign}${r.totalDaysDelta} days`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, addDateOffset, run, panelConfig: {
    sample: '2026-01-31, +1m +10d', modes: ['Result', 'JSON'], code: true,
    placeholder: 'YYYY-MM-DD, +1y -2m +3w +10d…', limitText: 'Up to 512 bytes · UTC exact', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
