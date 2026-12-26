(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["friday-13th-finder"] = factory();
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
  function findFriday13(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const m = /^(\d{1,4})(?:\s*[-–]\s*(\d{1,4}))?$/.exec(s);
    if (!m) throw new Error('Enter a year (2026) or range (2026-2030).');
    const y1 = +m[1], y2 = m[2] ? +m[2] : y1;
    if (y1 < 1 || y2 > 9999 || y1 > y2 || y2 - y1 > 100) throw new Error('Years must be within 1–9999 with span <= 100 years.');
    const dates = [];
    for (let y = y1; y <= y2; y++) for (let mo = 0; mo < 12; mo++) { const ms = utcMs(y, mo, 13); if (new Date(ms).getUTCDay() === 5) dates.push(fmtIso(ms)); }
    return { startYear: y1, endYear: y2, count: dates.length, dates };
  }
  function run(input, mode = 'List') { const r = findFriday13(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : [`Friday the 13th in ${r.startYear}${r.endYear !== r.startYear ? '–' + r.endYear : ''} (${r.count} found):`, ...r.dates].join('\n'); }
  return { MAX_INPUT_BYTES, findFriday13, run, panelConfig: { sample: '2026', modes: ['List', 'JSON'], code: true, placeholder: 'Year (2026) or range (2026-2030)…', limitText: 'Up to 256 bytes · max 100-yr span', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
