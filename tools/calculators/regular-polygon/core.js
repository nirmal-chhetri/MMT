(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["regular-polygon"] = factory();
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
    const t = checkStr(input, 'Enter "sides_n, sideLength_s" (e.g., 6, 10).');
    const [n, s] = parseNums(t, 2, 2, 'Enter 2 values: "sides_n, sideLength_s".');
    if (!Number.isInteger(n) || n < 3 || n > 10000) throw new Error('Number of sides n must be an integer between 3 and 10,000.');
    if (s <= 0) throw new Error('Side length must be greater than 0.');
    const perimeter = cz(n * s);
    const apothem = cz(s / (2 * Math.tan(Math.PI / n)));
    const circumradius = cz(s / (2 * Math.sin(Math.PI / n)));
    const area = cz(0.5 * perimeter * apothem);
    const interiorAngle = cz(((n - 2) * 180) / n);
    const exteriorAngle = cz(360 / n);
    return { sides: n, sideLength: s, perimeter, area, apothem, circumradius, interiorAngle, exteriorAngle };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Polygon          : ' + r.sides + '-gon (side = ' + fmt(r.sideLength, 4) + ')',
      'Area             : ' + fmt(r.area, 6),
      'Perimeter        : ' + fmt(r.perimeter, 6),
      'Apothem (inrad.) : ' + fmt(r.apothem, 6),
      'Circumradius (R) : ' + fmt(r.circumradius, 6),
      'Angles (int/ext) : ' + fmt(r.interiorAngle, 4) + '° / ' + fmt(r.exteriorAngle, 4) + '°'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "6, 10",
      modes: ["Regular Polygon"],
      code: true,
      placeholder: "Enter \"sides_n, sideLength_s\" (e.g., 6, 10 for a hexagon)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
