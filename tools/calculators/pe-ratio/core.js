(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pe-ratio"] = factory();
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

  function calculate(input, mode = 'P/E Ratio (price, eps)') {
    const t = checkStr(input, 'Enter "sharePrice, eps" (e.g., 150, 6.25).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values: "sharePrice, eps" (or "eps, targetPE").');
    if (a <= 0 || b <= 0) throw new Error('Both values must be greater than 0.');
    if (mode === 'Target Price (eps, targetPE)') {
      const eps = a, peRatio = b, price = cz(eps * peRatio);
      return { mode, price, eps, peRatio, earningsYieldPct: cz((1 / peRatio) * 100) };
    }
    const price = a, eps = b, peRatio = cz(price / eps);
    return { mode, price, eps, peRatio, earningsYieldPct: cz((eps / price) * 100) };
  }
  function format(input, mode = 'P/E Ratio (price, eps)') {
    const r = calculate(input, mode);
    return [
      'Share price      : ' + fm(r.price),
      'EPS (annual)     : ' + fm(r.eps),
      'P/E ratio        : ' + fmt(r.peRatio, 4) + '×',
      'Earnings yield   : ' + fmt(r.earningsYieldPct, 4) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "150, 6.25",
      modes: ["P/E Ratio (price, eps)","Target Price (eps, targetPE)"],
      code: true,
      placeholder: "Enter \"sharePrice, eps\" (e.g., 150, 6.25)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
