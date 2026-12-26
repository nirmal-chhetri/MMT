(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["heron-triangle"] = factory();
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
    const t = checkStr(input, 'Enter three side lengths "a, b, c" (e.g., 7, 8, 9).');
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive side lengths: "a, b, c".');
    if (a <= 0 || b <= 0 || c <= 0) throw new Error('All side lengths must be greater than 0.');
    if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Sides violate the triangle inequality.');
    const perimeter = cz(a + b + c);
    const s = cz(perimeter / 2);
    const area = cz(Math.sqrt(Math.max(0, s * (s - a) * (s - b) * (s - c))));
    const inradius = cz(area / s);
    const circumradius = cz((a * b * c) / (4 * area));
    const altitudes = [cz((2 * area) / a), cz((2 * area) / b), cz((2 * area) / c)];
    return { a, b, c, perimeter, semiperimeter: s, area, inradius, circumradius, altitudes };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Sides (a, b, c)  : ' + fmt(r.a, 4) + ', ' + fmt(r.b, 4) + ', ' + fmt(r.c, 4),
      'Semiperimeter (s): ' + fmt(r.semiperimeter, 6) + ' (perimeter: ' + fmt(r.perimeter, 6) + ')',
      'Area (Heron)     : ' + fmt(r.area, 6),
      'Inradius / Circ. : r = ' + fmt(r.inradius, 6) + ', R = ' + fmt(r.circumradius, 6),
      'Altitudes (ha..c): ' + r.altitudes.map(x => fmt(x, 4)).join(', ')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "7, 8, 9",
      modes: ["Heron’s Formula (a, b, c)"],
      code: true,
      placeholder: "Enter three side lengths \"a, b, c\" (e.g., 7, 8, 9)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
