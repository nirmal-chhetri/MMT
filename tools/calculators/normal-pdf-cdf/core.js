(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["normal-pdf-cdf"] = factory();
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

  function erf(x) {
    const s = x < 0 ? -1 : 1, a = Math.abs(x), t = 1 / (1 + 0.3275911 * a);
    return s * (1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-a * a));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "x" or "x, mean, stdDev" (e.g., 1.96, 0, 1).');
    const nums = parseNums(t, 1, 3, 'Enter 1 value ("x") or 3 values ("x, mean, stdDev").');
    if (nums.length === 2) throw new Error('Enter 1 value ("x") or 3 values ("x, mean, stdDev").');
    const [x, mu = 0, sd = 1] = nums;
    if (sd <= 0) throw new Error('Standard deviation must be greater than 0.');
    const z = cz((x - mu) / sd);
    const pdf = cz(Math.exp(-0.5 * z * z) / (sd * Math.sqrt(2 * Math.PI)));
    const cdf = cz(0.5 * (1 + erf(z / Math.SQRT2)));
    return { x, mean: mu, stdDev: sd, z, pdf, cdf, survival: cz(1 - cdf) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Z-score          : ' + fmt(r.z, 6),
      'PDF f(x)         : ' + fmt(r.pdf, 6),
      'CDF P(X <= x)    : ' + fmt(r.cdf, 6),
      'Survival P(X > x): ' + fmt(r.survival, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1.96, 0, 1",
      modes: ["Normal PDF & CDF"],
      code: true,
      placeholder: "Enter \"x\" (standard normal) or \"x, mean, stdDev\" (e.g., 1.96, 0, 1)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
