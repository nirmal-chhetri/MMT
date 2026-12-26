(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["binomial-prob"] = factory();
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
  function pmf(n, k, p) {
    if (p === 0) return k === 0 ? 1 : 0;
    if (p === 1) return k === n ? 1 : 0;
    return Math.exp(logFact(n) - logFact(k) - logFact(n - k) + k * Math.log(p) + (n - k) * Math.log(1 - p));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "n, k, p" (e.g., 10, 3, 0.5).');
    const [n, k, p] = parseNums(t, 3, 3, 'Enter 3 values: "trials_n, successes_k, prob_p".');
    if (!Number.isInteger(n) || !Number.isInteger(k) || n < 1 || n > 1000 || k < 0 || k > n) throw new Error('Require integer 1 <= n <= 1000 and 0 <= k <= n.');
    if (p < 0 || p > 1) throw new Error('Probability p must be between 0 and 1.');
    const exact = cz(pmf(n, k, p));
    let cdf = 0; for (let i = 0; i <= k; i++) cdf += pmf(n, i, p);
    cdf = cz(Math.min(1, cdf));
    const upper = cz(Math.max(0, 1 - cdf + exact));
    return { n, k, p, exact, cdf, atLeastK: upper, mean: cz(n * p), stdDev: cz(Math.sqrt(n * p * (1 - p))) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'P(X = ' + r.k + ')         : ' + fmt(r.exact, 6) + ' (' + fmt(r.exact * 100, 3) + '%)',
      'P(X <= ' + r.k + ')        : ' + fmt(r.cdf, 6),
      'P(X >= ' + r.k + ')        : ' + fmt(r.atLeastK, 6),
      'Mean / Std dev   : μ = ' + fmt(r.mean, 4) + ', σ = ' + fmt(r.stdDev, 4)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 3, 0.5",
      modes: ["Binomial Distribution"],
      code: true,
      placeholder: "Enter \"trials_n, successes_k, prob_p\" (e.g., 10, 3, 0.5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
