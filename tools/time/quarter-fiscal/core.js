(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["quarter-fiscal"] = factory();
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
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function quarterSpan(startYear, startMonth1) {
    const startMs = utcMs(startYear, startMonth1 - 1, 1);
    const endTotal = startYear * 12 + (startMonth1 - 1) + 3;
    const endY = Math.floor(endTotal / 12), endM0 = endTotal % 12;
    const endMs = utcMs(endY, endM0, 0);
    return { start: fmtIso(startMs), end: fmtIso(endMs), startMs, endMs, totalDays: Math.round((endMs - startMs) / MS_PER_DAY) + 1 };
  }
  function findQuarter(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/,|\r?\n/).map(s => s.trim()).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Use "YYYY-MM-DD" or "YYYY-MM-DD, fyStartMonth (1-12)".');
    const d = parseIsoDate(parts[0], 'Date');
    const fyStart = parts[1] !== undefined ? Number(parts[1]) : 1;
    if (!Number.isInteger(fyStart) || fyStart < 1 || fyStart > 12) throw new Error('Fiscal year start month must be an integer 1–12 (e.g., 4 for April, 10 for October).');
    const calQ = Math.floor((d.mo - 1) / 3) + 1;
    const calSpan = quarterSpan(d.y, (calQ - 1) * 3 + 1);
    const calDay = Math.round((d.ms - calSpan.startMs) / MS_PER_DAY) + 1;
    const offsetMonths = (d.mo - fyStart + 12) % 12;
    const fq = Math.floor(offsetMonths / 3) + 1;
    const fy = fyStart === 1 ? d.y : (d.mo >= fyStart ? d.y + 1 : d.y);
    const fqStartTotal = (d.y * 12 + (d.mo - 1)) - (offsetMonths % 3);
    const fqSpan = quarterSpan(Math.floor(fqStartTotal / 12), (fqStartTotal % 12) + 1);
    const fqDay = Math.round((d.ms - fqSpan.startMs) / MS_PER_DAY) + 1;
    return {
      date: fmtIso(d.ms),
      calendar: { quarter: `Q${calQ} ${d.y}`, start: calSpan.start, end: calSpan.end, dayInQuarter: calDay, totalDays: calSpan.totalDays },
      fiscal: { startMonth: MONTHS[fyStart - 1], fiscalYear: `FY${fy}`, quarter: `FQ${fq} FY${fy}`, start: fqSpan.start, end: fqSpan.end, dayInQuarter: fqDay, totalDays: fqSpan.totalDays }
    };
  }
  function run(input, mode = 'Summary') {
    const r = findQuarter(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Date            : ${r.date}`,
      `Calendar quarter: ${r.calendar.quarter} (${r.calendar.start} to ${r.calendar.end} · day ${r.calendar.dayInQuarter}/${r.calendar.totalDays})`,
      `Fiscal quarter  : ${r.fiscal.quarter} (FY starts ${r.fiscal.startMonth} · ${r.fiscal.start} to ${r.fiscal.end} · day ${r.fiscal.dayInQuarter}/${r.fiscal.totalDays})`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, findQuarter, run, panelConfig: {
    sample: '2026-10-15, 10', modes: ['Summary', 'JSON'], code: true,
    placeholder: 'YYYY-MM-DD[, fiscalStartMonth 1-12] (e.g., 2026-10-15, 10)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
