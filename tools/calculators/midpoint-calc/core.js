(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["midpoint-calc"] = factory();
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
    const t = checkStr(input, 'Enter 4 coordinates (2D) or 6 coordinates (3D), e.g., 2, 4, 8, 10.');
    const nums = parseNums(t, 4, 6, 'Enter 4 coordinates for 2D or 6 coordinates for 3D.');
    if (nums.length !== 4 && nums.length !== 6) throw new Error('Enter exactly 4 (2D) or 6 (3D) coordinates.');
    const is3d = nums.length === 6;
    const p1 = is3d ? nums.slice(0, 3) : nums.slice(0, 2);
    const p2 = is3d ? nums.slice(3, 6) : nums.slice(2, 4);
    const midpoint = p1.map((v, i) => cz((v + p2[i]) / 2));
    const q1 = p1.map((v, i) => cz(v + (p2[i] - v) * 0.25));
    const q3 = p1.map((v, i) => cz(v + (p2[i] - v) * 0.75));
    const length = cz(Math.hypot(...p1.map((v, i) => p2[i] - v)));
    return { dims: is3d ? 3 : 2, midpoint, q1, q3, length };
  }
  function format(input) {
    const r = calculate(input);
    const pt = arr => '(' + arr.map(x => fmt(x, 6)).join(', ') + ')';
    return [
      'Dimensions       : ' + r.dims + 'D',
      'Midpoint (50%)   : ' + pt(r.midpoint),
      'Quarter (25%)    : ' + pt(r.q1),
      'Three-qtr (75%)  : ' + pt(r.q3),
      'Segment length   : ' + fmt(r.length, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 4, 8, 10",
      modes: ["Auto (2D or 3D)"],
      code: true,
      placeholder: "Enter \"x1, y1, x2, y2\" (2D) or \"x1, y1, z1, x2, y2, z2\" (3D)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
