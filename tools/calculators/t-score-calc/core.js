(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["t-score-calc"] = factory();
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

  function calculate(input) {
    const t = checkStr(input, 'Enter "sampleMean, popMean, sampleStdDev, n" (e.g., 104.5, 100, 12, 36).');
    const [xBar, mu0, s, n] = parseNums(t, 4, 4, 'Enter 4 values: "sampleMean, popMean, sampleStdDev, n".');
    if (s <= 0 || !Number.isInteger(n) || n < 2) throw new Error('Sample std dev must be > 0 and n an integer >= 2.');
    const se = cz(s / Math.sqrt(n));
    const tScore = cz((xBar - mu0) / se);
    return { sampleMean: xBar, popMean: mu0, sampleStdDev: s, n, df: n - 1, standardError: se, tScore, cohensD: cz((xBar - mu0) / s) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      't-statistic      : ' + fmt(r.tScore, 6),
      'Degrees of freed.: ' + r.df,
      'Standard error   : ' + fmt(r.standardError, 6),
      'Cohen’s d        : ' + fmt(r.cohensD, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "104.5, 100, 12, 36",
      modes: ["One-Sample t-Score"],
      code: true,
      placeholder: "Enter \"sampleMean, popMean, sampleStdDev, n\" (e.g., 104.5, 100, 12, 36)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
