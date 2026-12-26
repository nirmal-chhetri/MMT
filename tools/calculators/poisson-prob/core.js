(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["poisson-prob"] = factory();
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

  function logFact(m) { let s = 0; for (let i = 2; i <= m; i++) s += Math.log(i); return s; }
  function pmf(lam, k) { return Math.exp(k * Math.log(lam) - lam - logFact(k)); }
  function calculate(input) {
    const t = checkStr(input, 'Enter "lambda, k" (e.g., 4.5, 3).');
    const [lam, k] = parseNums(t, 2, 2, 'Enter 2 values: "lambda, k".');
    if (lam <= 0 || lam > 1000 || !Number.isInteger(k) || k < 0 || k > 1000) throw new Error('Lambda must be in (0, 1000] and k an integer in [0, 1000].');
    const exact = cz(pmf(lam, k));
    let cdf = 0; for (let i = 0; i <= k; i++) cdf += pmf(lam, i);
    cdf = cz(Math.min(1, cdf));
    return { lambda: lam, k, exact, cdf, atLeastK: cz(Math.max(0, 1 - cdf + exact)), stdDev: cz(Math.sqrt(lam)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'P(X = ' + r.k + ')         : ' + fmt(r.exact, 6) + ' (' + fmt(r.exact * 100, 3) + '%)',
      'P(X <= ' + r.k + ')        : ' + fmt(r.cdf, 6),
      'P(X >= ' + r.k + ')        : ' + fmt(r.atLeastK, 6),
      'Mean / Std dev   : μ = ' + fmt(r.lambda, 4) + ', σ = ' + fmt(r.stdDev, 4)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "4.5, 3",
      modes: ["Poisson Distribution"],
      code: true,
      placeholder: "Enter \"lambda, k\" (e.g., 4.5, 3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
