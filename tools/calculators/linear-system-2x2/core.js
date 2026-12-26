(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["linear-system-2x2"] = factory();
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
    const t = checkStr(input, 'Enter 6 coefficients "a1, b1, c1, a2, b2, c2" (e.g., 2, 3, 13, 4, -1, 5).');
    const [a1, b1, c1, a2, b2, c2] = parseNums(t, 6, 6, 'Enter 6 numbers: "a1, b1, c1, a2, b2, c2".');
    const det = cz(a1 * b2 - a2 * b1);
    const detX = cz(c1 * b2 - c2 * b1), detY = cz(a1 * c2 - a2 * c1);
    if (Math.abs(det) < 1e-12) {
      const status = Math.abs(detX) < 1e-12 && Math.abs(detY) < 1e-12 ? 'Infinitely many solutions (dependent)' : 'No solution (parallel lines)';
      return { unique: false, det: 0, x: null, y: null, status };
    }
    return { unique: true, det, x: cz(detX / det), y: cz(detY / det), status: 'Unique solution' };
  }
  function format(input) {
    const r = calculate(input);
    if (!r.unique) return 'Determinant      : 0\nResult           : ' + r.status;
    return ['Determinant (D)  : ' + fmt(r.det, 6), 'x                : ' + fmt(r.x, 6), 'y                : ' + fmt(r.y, 6)].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 3, 13\n4, -1, 5",
      modes: ["Solve (x, y)"],
      code: true,
      placeholder: "Enter \"a1, b1, c1, a2, b2, c2\" for a1x+b1y=c1, a2x+b2y=c2…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
