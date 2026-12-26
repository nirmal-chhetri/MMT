(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pearson-corr"] = factory();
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

  function calculate(input) {
    const t = checkStr(input, 'Enter (x, y) pairs, one per line (e.g., 1, 2).');
    const lines = t.split(/[\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 500) throw new Error('Enter between 2 and 500 (x, y) pairs.');
    const xs = [], ys = [];
    for (const ln of lines) {
      const p = ln.split(/[:,\s]+/).filter(Boolean);
      if (p.length !== 2) throw new Error('Each line must have 2 numbers "x, y" ("' + ln + '").');
      xs.push(parseNumToken(p[0])); ys.push(parseNumToken(p[1]));
    }
    const n = xs.length;
    const mx = xs.reduce((a, b) => a + b, 0) / n, my = ys.reduce((a, b) => a + b, 0) / n;
    let sxx = 0, syy = 0, sxy = 0;
    for (let i = 0; i < n; i++) { const dx = xs[i] - mx, dy = ys[i] - my; sxx += dx * dx; syy += dy * dy; sxy += dx * dy; }
    if (sxx === 0 || syy === 0) throw new Error('Correlation is undefined when X or Y has zero variance.');
    const r = cz(sxy / Math.sqrt(sxx * syy));
    return { n, meanX: cz(mx), meanY: cz(my), r, rSquared: cz(r * r), sampleCovariance: cz(sxy / (n - 1)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Pairs (n)        : ' + r.n,
      'Pearson r        : ' + fmt(r.r, 6),
      'R-squared (R²)   : ' + fmt(r.rSquared, 6),
      'Sample cov(X, Y) : ' + fmt(r.sampleCovariance, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, 2\n2, 4\n3, 5\n4, 8\n5, 10",
      modes: ["Pearson r"],
      code: true,
      placeholder: "One (x, y) pair per line (e.g., 1, 2)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
