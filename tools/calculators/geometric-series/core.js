(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["geometric-series"] = factory();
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
    const t = checkStr(input, 'Enter "a1, r, n" (e.g., 2, 0.5, 10).');
    const [a1, r, n] = parseNums(t, 3, 3, 'Enter 3 values: "firstTerm, ratio, n".');
    if (!Number.isInteger(n) || n < 1 || n > 1000) throw new Error('Term count n must be an integer between 1 and 1,000.');
    const an = cz(a1 * Math.pow(r, n - 1));
    const sum = r === 1 ? cz(a1 * n) : cz(a1 * ((1 - Math.pow(r, n)) / (1 - r)));
    if (!Number.isFinite(an) || !Number.isFinite(sum)) throw new Error('Series overflows finite floating-point range.');
    const infiniteSum = Math.abs(r) < 1 ? cz(a1 / (1 - r)) : null;
    return { a1, r, n, nthTerm: an, sum, infiniteSum };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Nth term (a_' + r.n + ') : ' + fmt(r.nthTerm, 6),
      'Partial sum S_n  : ' + fmt(r.sum, 6),
      'Infinite sum S_∞ : ' + (r.infiniteSum === null ? 'Diverges (|r| >= 1)' : fmt(r.infiniteSum, 6))
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 0.5, 10",
      modes: ["Geometric Series"],
      code: true,
      placeholder: "Enter \"firstTerm_a1, ratio_r, n\" (e.g., 2, 0.5, 10)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
