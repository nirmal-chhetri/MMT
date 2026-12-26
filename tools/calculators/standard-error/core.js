(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["standard-error"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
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
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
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

  function calculate(input, mode = 'From Data Series (x1, x2, ...)') {
    const t = checkStr(input, 'Enter data values (e.g., 12, 15, 14, 10, 18, 16) or "stdDev, n".');
    if (mode === 'From Summary (stdDev, n)') {
      const [sd, n] = parseNums(t, 2, 2, 'Enter 2 values: "stdDev, n".');
      if (sd < 0 || !Number.isInteger(n) || n < 1) throw new Error('Standard deviation must be >= 0 and n an integer >= 1.');
      const sem = cz(sd / Math.sqrt(n));
      return { mode, n, mean: null, sampleStdDev: sd, standardError: sem, moe95: cz(1.959963984540054 * sem) };
    }
    const tokens = t.split(/[\s,;]+/).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 500) throw new Error('Enter between 2 and 500 numbers.');
    const vals = tokens.map(parseNumToken);
    const n = vals.length;
    const mean = vals.reduce((a, b) => a + b, 0) / n;
    const sumSq = vals.reduce((a, x) => a + (x - mean) * (x - mean), 0);
    const sampleStdDev = cz(Math.sqrt(sumSq / (n - 1)));
    const sem = cz(sampleStdDev / Math.sqrt(n));
    return { mode, n, mean: cz(mean), sampleStdDev, standardError: sem, moe95: cz(1.959963984540054 * sem) };
  }
  function format(input, mode = 'From Data Series (x1, x2, ...)') {
    const r = calculate(input, mode);
    const lines = ['Sample size (n)  : ' + r.n];
    if (r.mean !== null) lines.push('Sample mean      : ' + fmt(r.mean, 6));
    lines.push(
      'Sample std dev   : ' + fmt(r.sampleStdDev, 6),
      'Standard error   : ' + fmt(r.standardError, 6),
      '95% MOE (1.96×SE): ±' + fmt(r.moe95, 6)
    );
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "12, 15, 14, 10, 18, 16",
      modes: ["From Data Series (x1, x2, ...)","From Summary (stdDev, n)"],
      code: true,
      placeholder: "Enter data values (e.g., 12, 15, 14, 10, 18, 16) or \"stdDev, n\"…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
