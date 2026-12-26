(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["distance-2d-3d"] = factory();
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

  function calculate(input, mode = 'Auto (4 vals = 2D, 6 vals = 3D)') {
    const t = checkStr(input, 'Enter 4 values (2D) or 6 values (3D), e.g., 1, 2, 3, 4, 6, 3.');
    const nums = parseNums(t, 4, 6, 'Enter 4 values for 2D or 6 values for 3D.');
    const is3d = mode === '3D Points' || (mode.startsWith('Auto') && nums.length === 6);
    if (is3d && nums.length !== 6) throw new Error('Enter 6 coordinates for 3D: "x1, y1, z1, x2, y2, z2".');
    if (!is3d && nums.length !== 4) throw new Error('Enter 4 coordinates for 2D: "x1, y1, x2, y2".');
    const dx = is3d ? cz(nums[3] - nums[0]) : cz(nums[2] - nums[0]);
    const dy = is3d ? cz(nums[4] - nums[1]) : cz(nums[3] - nums[1]);
    const dz = is3d ? cz(nums[5] - nums[2]) : 0;
    const euclidean = cz(Math.hypot(dx, dy, dz));
    const manhattan = cz(Math.abs(dx) + Math.abs(dy) + Math.abs(dz));
    const chebyshev = cz(Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dz)));
    return { dims: is3d ? 3 : 2, delta: is3d ? [dx, dy, dz] : [dx, dy], euclidean, manhattan, chebyshev };
  }
  function format(input, mode = 'Auto (4 vals = 2D, 6 vals = 3D)') {
    const r = calculate(input, mode);
    return [
      'Dimensions       : ' + r.dims + 'D',
      'Delta vector     : (' + r.delta.map(x => fmt(x, 6)).join(', ') + ')',
      'Euclidean (L2)   : ' + fmt(r.euclidean, 6),
      'Manhattan (L1)   : ' + fmt(r.manhattan, 6),
      'Chebyshev (L∞)   : ' + fmt(r.chebyshev, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, 2, 3, 4, 6, 3",
      modes: ["Auto (4 vals = 2D, 6 vals = 3D)","2D Points","3D Points"],
      code: true,
      placeholder: "Enter \"x1, y1, x2, y2\" (2D) or \"x1, y1, z1, x2, y2, z2\" (3D)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
