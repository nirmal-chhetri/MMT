(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dot-cross-product"] = factory();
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
    const t = checkStr(input, 'Enter 6 numbers "ax, ay, az, bx, by, bz" (or 4 for 2D).');
    const nums = parseNums(t, 4, 6, 'Enter 4 values (2D) or 6 values (3D) for vectors A and B.');
    if (nums.length !== 4 && nums.length !== 6) throw new Error('Enter 4 (2D) or 6 (3D) components.');
    const [ax, ay, az, bx, by, bz] = nums.length === 6 ? nums : [nums[0], nums[1], 0, nums[2], nums[3], 0];
    const dot = cz(ax * bx + ay * by + az * bz);
    const cross = [cz(ay * bz - az * by), cz(az * bx - ax * bz), cz(ax * by - ay * bx)];
    const magA = cz(Math.hypot(ax, ay, az));
    const magB = cz(Math.hypot(bx, by, bz));
    const magCross = cz(Math.hypot(...cross));
    const angleDeg = magA > 0 && magB > 0
      ? cz((Math.acos(Math.max(-1, Math.min(1, dot / (magA * magB)))) * 180) / Math.PI)
      : null;
    return { a: [ax, ay, az], b: [bx, by, bz], dot, cross, magA, magB, magCross, angleDeg };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Dot product A·B  : ' + fmt(r.dot, 6),
      'Cross prod A×B   : (' + r.cross.map(v => fmt(v, 6)).join(', ') + ')',
      '|A×B| (area)     : ' + fmt(r.magCross, 6),
      '|A|, |B|         : ' + fmt(r.magA, 6) + ', ' + fmt(r.magB, 6),
      'Angle between    : ' + (r.angleDeg === null ? 'Undefined (zero vector)' : fmt(r.angleDeg, 4) + '°')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, 2, 3, 4, 5, 6",
      modes: ["Dot & Cross Product"],
      code: true,
      placeholder: "Enter \"ax, ay, az, bx, by, bz\" (or 4 values for 2D)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
