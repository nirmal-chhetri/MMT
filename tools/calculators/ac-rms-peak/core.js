(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ac-rms-peak"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const encoder = new TextEncoder();
  const cz = n => (Object.is(n, -0) || n === 0 ? 0 : n);
  const fmt = (n, d = 6) => {
    const c = cz(n);
    if (c === 0) return '0';
    const a = Math.abs(c);
    if (a >= 1e12 || a < 1e-6) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(d))));
  };
  const fm = n => cz(Number(cz(n).toFixed(2))).toFixed(2);
  function checkStr(input, emptyMsg) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const t = input.trim();
    if (!t) throw new Error(emptyMsg);
    return t;
  }
  function parseNumToken(raw) {
    const s = raw
      .replace(/^[a-zA-Z0-9 _/()-]*[:=]\s*/, '')
      .replace(/^[$€£¥]/, '')
      .replace(/(?:%|years?|yrs?|months?|mo|days?|hrs?|hours?|mins?|secs?|km|cm|mm|ft|in|kg|lb|lbs|kw|hz|khz|mhz|ghz|deg|°|rad|oz|w|m|s|g)$/i, '')
      .replace(/,/g, '')
      .trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) throw new Error('Invalid number: "' + raw + '".');
    const v = Number(s);
    if (!Number.isFinite(v)) throw new Error('Enter finite numbers.');
    return cz(v);
  }
  function parseNums(t, min, max, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length < min || parts.length > max) throw new Error(usage);
    return parts.map(parseNumToken);
  }

  function calculate(input, mode = 'From RMS (Vrms)') {
    const t = checkStr(input, 'Enter a non-negative amplitude (e.g., 120).');
    const [val] = parseNums(t, 1, 1, 'Enter 1 non-negative value.');
    if (val < 0) throw new Error('Amplitude cannot be negative.');
    let peak;
    if (mode.includes('Peak-to-Peak')) peak = val / 2;
    else if (mode.includes('Peak')) peak = val;
    else peak = val * Math.SQRT2;
    return { mode, rms: cz(peak / Math.SQRT2), peak: cz(peak), peakToPeak: cz(2 * peak), avgRectified: cz((2 * peak) / Math.PI) };
  }
  function format(input, mode = 'From RMS (Vrms)') {
    const r = calculate(input, mode);
    return [
      'RMS              : ' + fmt(r.rms, 6),
      'Peak (Vp)        : ' + fmt(r.peak, 6),
      'Peak-to-Peak     : ' + fmt(r.peakToPeak, 6),
      'Rectified avg    : ' + fmt(r.avgRectified, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "120",
      modes: ["From RMS (Vrms)","From Peak (Vp)","From Peak-to-Peak (Vpp)"],
      code: true,
      placeholder: "Enter voltage/current amplitude (e.g., 120 for 120 Vrms)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
