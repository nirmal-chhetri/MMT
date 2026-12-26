(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["geometric-mean"] = factory();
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
    const t = checkStr(input, 'Enter positive numbers (e.g., 4, 16, 64).');
    const tokens = t.split(/[\s,;]+/).filter(Boolean);
    if (tokens.length < 1 || tokens.length > 500) throw new Error('Enter between 1 and 500 positive numbers.');
    const vals = tokens.map(parseNumToken);
    let logSum = 0, sum = 0;
    for (const v of vals) {
      if (v <= 0) throw new Error('Geometric mean requires all values to be > 0.');
      logSum += Math.log(v);
      sum += v;
    }
    const geometricMean = cz(Math.exp(logSum / vals.length));
    const arithmeticMean = cz(sum / vals.length);
    return { count: vals.length, geometricMean, arithmeticMean, min: Math.min(...vals), max: Math.max(...vals) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Count (n)        : ' + r.count,
      'Geometric mean   : ' + fmt(r.geometricMean, 6),
      'Arithmetic mean  : ' + fmt(r.arithmeticMean, 6),
      'Min / Max        : ' + fmt(r.min, 6) + ' / ' + fmt(r.max, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "4, 16, 64",
      modes: ["Geometric Mean"],
      code: true,
      placeholder: "Enter positive numbers separated by commas or spaces (e.g., 4, 16, 64)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
