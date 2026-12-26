(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["charles-law"] = factory();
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

  function calculate(input, mode = 'Kelvin: Solve V2 (V1, T1 K, T2 K)') {
    const t = checkStr(input, 'Enter 3 values (e.g., 2.5, 300, 360).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 values for Charles’s Law.');
    if (mode.startsWith('Celsius')) {
      const v1 = a, t1K = b + 273.15, t2K = c + 273.15;
      if (v1 <= 0 || t1K <= 0 || t2K <= 0) throw new Error('Volume must be > 0 and temperatures above absolute zero (-273.15 °C).');
      const v2 = cz((v1 * t2K) / t1K);
      return { mode, v1, t1K: cz(t1K), v2, t2K: cz(t2K), t2C: cz(t2K - 273.15) };
    }
    if (mode.includes('Solve T2')) {
      const [v1, t1K, v2] = [a, b, c];
      if (v1 <= 0 || t1K <= 0 || v2 <= 0) throw new Error('V1, T1 (K), and V2 must be > 0.');
      const t2K = cz((t1K * v2) / v1);
      return { mode, v1, t1K, v2, t2K, t2C: cz(t2K - 273.15) };
    }
    const [v1, t1K, t2K] = [a, b, c];
    if (v1 <= 0 || t1K <= 0 || t2K <= 0) throw new Error('V1, T1 (K), and T2 (K) must be > 0.');
    return { mode, v1, t1K, v2: cz((v1 * t2K) / t1K), t2K, t2C: cz(t2K - 273.15) };
  }
  function format(input, mode = 'Kelvin: Solve V2 (V1, T1 K, T2 K)') {
    const r = calculate(input, mode);
    return [
      'Initial (V1, T1) : ' + fmt(r.v1, 6) + ', ' + fmt(r.t1K, 4) + ' K',
      'Final   (V2, T2) : ' + fmt(r.v2, 6) + ', ' + fmt(r.t2K, 4) + ' K (' + fmt(r.t2C, 2) + ' °C)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2.5, 300, 360",
      modes: ["Kelvin: Solve V2 (V1, T1 K, T2 K)","Celsius: Solve V2 (V1, T1 °C, T2 °C)","Kelvin: Solve T2 (V1, T1 K, V2)"],
      code: true,
      placeholder: "Enter \"V1, T1, T2\" (e.g., 2.5, 300, 360 in Kelvin)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
