(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["exp-moving-avg"] = factory();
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
    const t = checkStr(input, 'Enter "periodN; v1, v2, v3..." (e.g., 3; 10, 12, 15, 14, 18, 20).');
    const [head, rest] = t.split(';');
    if (!rest || !rest.trim()) throw new Error('Separate period N and series with a semicolon ";".');
    const n = parseNumToken(head.trim());
    const vals = rest.split(/[\s,]+/).filter(Boolean).map(parseNumToken);
    if (!Number.isInteger(n) || n < 1 || n > vals.length) throw new Error('Period N must be an integer between 1 and series length.');
    if (vals.length > 500) throw new Error('Enter at most 500 series values.');
    const alpha = 2 / (n + 1);
    const seed = vals.slice(0, n).reduce((a, b) => a + b, 0) / n;
    const ema = [cz(seed)];
    for (let i = n; i < vals.length; i++) {
      ema.push(cz(vals[i] * alpha + ema[ema.length - 1] * (1 - alpha)));
    }
    return { period: n, alpha: cz(alpha), ema, latest: ema[ema.length - 1] };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Period / α       : N = ' + r.period + ', α = ' + fmt(r.alpha, 6),
      'Latest EMA       : ' + fmt(r.latest, 6),
      'EMA series       : ' + r.ema.map(x => fmt(x, 4)).join(', ')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3; 10, 12, 15, 14, 18, 20",
      modes: ["EMA (α = 2/(N+1))"],
      code: true,
      placeholder: "Enter \"periodN; x1, x2, x3, ...\" (e.g., 3; 10, 12, 15, 14, 18, 20)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
