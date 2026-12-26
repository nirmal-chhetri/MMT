(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["arithmetic-series"] = factory();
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
    const t = checkStr(input, 'Enter "a1, d, n" (e.g., 3, 5, 10).');
    const [a1, d, n] = parseNums(t, 3, 3, 'Enter 3 values: "firstTerm, commonDiff, n".');
    if (!Number.isInteger(n) || n < 1 || n > 1e9) throw new Error('Term count n must be an integer between 1 and 1,000,000,000.');
    const an = cz(a1 + (n - 1) * d);
    const sum = cz((n / 2) * (a1 + an));
    const preview = [];
    for (let k = 0; k < Math.min(n, 8); k++) preview.push(cz(a1 + k * d));
    return { a1, d, n, nthTerm: an, sum, preview };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Nth term (a_' + r.n + ') : ' + fmt(r.nthTerm, 6),
      'Sum (S_' + r.n + ')      : ' + fmt(r.sum, 6),
      'First terms      : ' + r.preview.map(x => fmt(x, 4)).join(', ') + (r.n > 8 ? ', …' : '')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3, 5, 10",
      modes: ["Nth Term & Sum"],
      code: true,
      placeholder: "Enter \"firstTerm_a1, commonDiff_d, n\" (e.g., 3, 5, 10)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
