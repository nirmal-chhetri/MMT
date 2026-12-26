(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["age-in-seconds"] = factory();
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
  function calcAgeSeconds(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    if (!parts.length || parts.length > 2) throw new Error('Enter "DOB" or "DOB, referenceDate" (YYYY-MM-DD).');
    const dob = parseIsoDate(parts[0], 'Birth date');
    const now = new Date();
    const ref = parts[1] ? parseIsoDate(parts[1], 'Reference date') : parseIsoDate(fmtIso(utcMs(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())), 'Reference date');
    const days = Math.round((ref.ms - dob.ms) / MS_PER_DAY);
    if (days < 0) throw new Error('Birth date cannot be after reference date.');
    const oneBillionDate = fmtIso(dob.ms + 1e9 * 1000);
    return { dob: fmtIso(dob.ms), reference: fmtIso(ref.ms), days, hours: days * 24, minutes: days * 1440, seconds: days * 86400, billionSecondDate: oneBillionDate };
  }
  function run(input, mode = 'Summary') { const r = calcAgeSeconds(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : [`Elapsed   : ${r.dob} → ${r.reference}`, `Days      : ${r.days.toLocaleString()}`, `Hours     : ${r.hours.toLocaleString()}`, `Minutes   : ${r.minutes.toLocaleString()}`, `Seconds   : ${r.seconds.toLocaleString()}`, `1B sec day: ${r.billionSecondDate}`].join('\n'); }
  return { MAX_INPUT_BYTES, calcAgeSeconds, run, panelConfig: { sample: '1996-06-15, 2026-06-15', modes: ['Summary', 'JSON'], code: true, placeholder: 'DOB[, referenceDate] (YYYY-MM-DD)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
