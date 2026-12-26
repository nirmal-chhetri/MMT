(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["decimal-hours"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function convertDecimalHours(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s) throw new Error('Enter decimal hours (e.g., 7.75) or HH:MM[:SS] (e.g., 07:45:00).');
    let totalSeconds, detected;
    const hms = /^([+-])?(\d+):([0-5]?\d)(?::([0-5]?\d))?$/.exec(s);
    if (hms) {
      detected = 'HH:MM:SS';
      const sign = hms[1] === '-' ? -1 : 1;
      const h = Number(hms[2]), m = Number(hms[3]), sec = hms[4] ? Number(hms[4]) : 0;
      totalSeconds = norm0(sign * (h * 3600 + m * 60 + sec));
    } else if (/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) {
      detected = 'Decimal hours';
      const dec = Number(s);
      if (!Number.isFinite(dec) || Math.abs(dec) > 1e6) throw new Error('Decimal hours must be between -1,000,000 and 1,000,000.');
      totalSeconds = norm0(Math.round(dec * 3600));
    } else {
      throw new Error('Enter a valid decimal number (7.75) or time (07:45:00).');
    }
    const neg = totalSeconds < 0, a = Math.abs(totalSeconds);
    const h = Math.floor(a / 3600), m = Math.floor((a % 3600) / 60), sec = a % 60;
    const rMin = Math.round(a / 60), rh = Math.floor(rMin / 60), rm = rMin % 60;
    const p = n => String(n).padStart(2, '0');
    return {
      detected,
      decimalHours: norm0(Number((totalSeconds / 3600).toFixed(6))),
      hhmmss: `${neg ? '-' : ''}${p(h)}:${p(m)}:${p(sec)}`,
      hhmmRounded: `${neg ? '-' : ''}${p(rh)}:${p(rm)}`,
      totalMinutes: norm0(Number((totalSeconds / 60).toFixed(4))),
      totalSeconds
    };
  }
  function run(input, mode = 'Auto convert') {
    const r = convertDecimalHours(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Detected      : ${r.detected}`,
      `Decimal hours : ${r.decimalHours} h`,
      `HH:MM:SS      : ${r.hhmmss}`,
      `HH:MM rounded : ${r.hhmmRounded}`,
      `Total minutes : ${r.totalMinutes} min (${r.totalSeconds} s)`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, convertDecimalHours, run, panelConfig: {
    sample: '7.75', modes: ['Auto convert', 'JSON'], code: true,
    placeholder: 'e.g., 7.75, 07:45:00, or -1.5…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
