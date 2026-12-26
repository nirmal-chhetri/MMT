(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hms-to-seconds"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function hmsToSeconds(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    const m = /^([+-])?(?:(\d+)\s*d\s+)?(\d+):([0-5]?\d)(?::([0-5]?\d(?:\.\d+)?))?$/i.exec(s);
    if (!m) throw new Error('Use HH:MM:SS, HH:MM, or "Dd HH:MM:SS" (e.g., 02:30:45 or 1d 02:03:04).');
    const sign = m[1] === '-' ? -1 : 1;
    const d = m[2] ? Number(m[2]) : 0, h = Number(m[3]), mn = Number(m[4]), sc = m[5] ? Number(m[5]) : 0;
    const total = norm0(sign * (d * 86400 + h * 3600 + mn * 60 + sc));
    return {
      totalSeconds: norm0(Number(total.toFixed(6))),
      totalMs: norm0(Math.round(total * 1000)),
      totalMinutes: norm0(Number((total / 60).toFixed(4))),
      decimalHours: norm0(Number((total / 3600).toFixed(6)))
    };
  }
  function run(input, mode = 'Summary') {
    const r = hmsToSeconds(input);
    if (mode === 'Seconds only') return String(r.totalSeconds);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Total seconds: ${r.totalSeconds} s`, `Total ms     : ${r.totalMs} ms`, `Total minutes: ${r.totalMinutes} min`, `Decimal hours: ${r.decimalHours} h`].join('\n');
  }
  return { MAX_INPUT_BYTES, hmsToSeconds, run, panelConfig: {
    sample: '1d 02:03:04', modes: ['Summary', 'Seconds only', 'JSON'], code: true,
    placeholder: 'e.g., 02:30:45, 26:03:04, or 1d 02:03:04…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
