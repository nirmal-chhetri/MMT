(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["slope-intercept"] = factory();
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
    const t = checkStr(input, 'Enter "x1, y1, x2, y2" (e.g., 1, 2, 5, 10).');
    const [x1, y1, x2, y2] = parseNums(t, 4, 4, 'Enter 4 coordinates: "x1, y1, x2, y2".');
    const dx = cz(x2 - x1), dy = cz(y2 - y1);
    if (dx === 0 && dy === 0) throw new Error('The two points must be distinct.');
    const distance = cz(Math.hypot(dx, dy));
    const angleDeg = cz((Math.atan2(dy, dx) * 180) / Math.PI);
    if (dx === 0) {
      return { vertical: true, slope: null, yIntercept: null, xIntercept: x1, equation: 'x = ' + fmt(x1, 4), distance, angleDeg };
    }
    const m = cz(dy / dx);
    const b = cz(y1 - m * x1);
    const xIntercept = m === 0 ? null : cz(-b / m);
    const sign = b >= 0 ? ' + ' : ' - ';
    const eq = m === 0 ? 'y = ' + fmt(b, 4) : 'y = ' + fmt(m, 4) + 'x' + (b === 0 ? '' : sign + fmt(Math.abs(b), 4));
    return { vertical: false, slope: m, yIntercept: b, xIntercept, equation: eq, distance, angleDeg };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Equation         : ' + r.equation,
      'Slope (m)        : ' + (r.vertical ? 'Undefined (vertical)' : fmt(r.slope, 6)),
      'Y-intercept (b)  : ' + (r.yIntercept === null ? 'None' : fmt(r.yIntercept, 6)),
      'X-intercept      : ' + (r.xIntercept === null ? 'None (horizontal)' : fmt(r.xIntercept, 6)),
      'Angle            : ' + fmt(r.angleDeg, 4) + '°',
      'Segment length   : ' + fmt(r.distance, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, 2, 5, 10",
      modes: ["Two Points (x1, y1, x2, y2)"],
      code: true,
      placeholder: "Enter \"x1, y1, x2, y2\" (e.g., 1, 2, 5, 10)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
