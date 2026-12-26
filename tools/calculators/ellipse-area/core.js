(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ellipse-area"] = factory();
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
    const t = checkStr(input, 'Enter "semiAxisA, semiAxisB" (e.g., 10, 6).');
    const [aIn, bIn] = parseNums(t, 2, 2, 'Enter 2 positive semi-axis lengths: "a, b".');
    if (aIn <= 0 || bIn <= 0) throw new Error('Semi-axis lengths must be greater than 0.');
    const a = Math.max(aIn, bIn), b = Math.min(aIn, bIn);
    const area = cz(Math.PI * a * b);
    const h = Math.pow((a - b) / (a + b), 2);
    const perimeter = cz(Math.PI * (a + b) * (1 + (3 * h) / (10 + Math.sqrt(4 - 3 * h))));
    const focalDistance = cz(Math.sqrt(a * a - b * b));
    const eccentricity = cz(focalDistance / a);
    return { semiMajor: a, semiMinor: b, area, perimeter, focalDistance, eccentricity };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Semi-axes (a, b) : ' + fmt(r.semiMajor, 6) + ', ' + fmt(r.semiMinor, 6),
      'Area (πab)       : ' + fmt(r.area, 6),
      'Perimeter (Ram.) : ' + fmt(r.perimeter, 6),
      'Eccentricity (e) : ' + fmt(r.eccentricity, 6),
      'Focal dist (c)   : ' + fmt(r.focalDistance, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 6",
      modes: ["Ellipse Metrics"],
      code: true,
      placeholder: "Enter \"semiAxisA, semiAxisB\" (e.g., 10, 6)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
