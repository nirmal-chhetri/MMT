(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["seconds-to-hms"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const norm0 = n => (n === 0 ? 0 : n);
  function secondsToHms(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/,/g, '');
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Enter a numeric duration in seconds (e.g., 93784).');
    const sec = norm0(Number(s));
    if (!Number.isFinite(sec) || Math.abs(sec) > 1e12) throw new Error('Seconds value out of range.');
    const neg = sec < 0, a = Math.abs(sec);
    const whole = Math.floor(a), frac = Number((a - whole).toFixed(3));
    const totalH = Math.floor(whole / 3600), m = Math.floor((whole % 3600) / 60), sc = whole % 60;
    const days = Math.floor(totalH / 24), remH = totalH % 24;
    const p = n => String(n).padStart(2, '0');
    const fracStr = frac > 0 ? frac.toFixed(3).slice(1).replace(/0+$/, '') : '';
    const sign = neg ? '-' : '';
    return {
      seconds: sec,
      hhmmss: `${sign}${p(totalH)}:${p(m)}:${p(sc)}${fracStr}`,
      daysClock: `${sign}${days}d ${p(remH)}:${p(m)}:${p(sc)}${fracStr}`,
      totalMinutes: norm0(Number((sec / 60).toFixed(4))),
      decimalHours: norm0(Number((sec / 3600).toFixed(6)))
    };
  }
  function run(input, mode = 'Summary') {
    const r = secondsToHms(input);
    if (mode === 'HH:MM:SS only') return r.hhmmss;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`HH:MM:SS     : ${r.hhmmss}`, `Days + clock : ${r.daysClock}`, `Total minutes: ${r.totalMinutes} min`, `Decimal hours: ${r.decimalHours} h`].join('\n');
  }
  return { MAX_INPUT_BYTES, secondsToHms, run, panelConfig: {
    sample: '93784', modes: ['Summary', 'HH:MM:SS only', 'JSON'], code: true,
    placeholder: 'Total seconds (e.g., 3661, 93784, or 125.5)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
