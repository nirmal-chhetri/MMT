(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["trapezoid-area"] = factory();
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
    const t = checkStr(input, 'Enter "base1, base2, height" (e.g., 8, 12, 5).');
    const [a, b, h] = parseNums(t, 3, 3, 'Enter 3 positive values: "base1, base2, height".');
    if (a <= 0 || b <= 0 || h <= 0) throw new Error('Bases and height must be greater than 0.');
    const midsegment = cz((a + b) / 2);
    const area = cz(midsegment * h);
    const legIso = cz(Math.hypot((b - a) / 2, h));
    const perimIso = cz(a + b + 2 * legIso);
    return { base1: a, base2: b, height: h, midsegment, area, isoscelesLeg: legIso, isoscelesPerimeter: perimIso };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Bases (a, b)     : ' + fmt(r.base1, 4) + ', ' + fmt(r.base2, 4),
      'Height (h)       : ' + fmt(r.height, 4),
      'Midsegment       : ' + fmt(r.midsegment, 6),
      'Area             : ' + fmt(r.area, 6),
      'If isosceles per.: ' + fmt(r.isoscelesPerimeter, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "8, 12, 5",
      modes: ["Trapezoid Area"],
      code: true,
      placeholder: "Enter \"base1, base2, height\" (e.g., 8, 12, 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
