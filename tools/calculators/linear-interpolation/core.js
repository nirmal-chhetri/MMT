(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["linear-interpolation"] = factory();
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

  function calculate(input, mode = 'Interpolate Y at X (x1, y1, x2, y2, x)') {
    const tStr = checkStr(input, 'Enter "x1, y1, x2, y2, x" (e.g., 0, 32, 100, 212, 25).');
    if (mode === 'Lerp (a, b, t)') {
      const [a, b, t] = parseNums(tStr, 3, 3, 'Enter 3 numbers: "a, b, t".');
      const y = cz(a + t * (b - a));
      return { mode, a, b, t, result: y, extrapolated: t < 0 || t > 1 };
    }
    if (mode === 'Inverse Lerp (a, b, value)') {
      const [a, b, val] = parseNums(tStr, 3, 3, 'Enter 3 numbers: "a, b, value".');
      if (b === a) throw new Error('Endpoints a and b must differ.');
      const t = cz((val - a) / (b - a));
      return { mode, a, b, value: val, t, extrapolated: t < 0 || t > 1 };
    }
    const [x1, y1, x2, y2, x] = parseNums(tStr, 5, 5, 'Enter 5 numbers: "x1, y1, x2, y2, x".');
    if (x2 === x1) throw new Error('x1 and x2 must be distinct.');
    const t = cz((x - x1) / (x2 - x1));
    const y = cz(y1 + t * (y2 - y1));
    return { mode, x1, y1, x2, y2, x, t, y, slope: cz((y2 - y1) / (x2 - x1)), extrapolated: t < 0 || t > 1 };
  }
  function format(input, mode = 'Interpolate Y at X (x1, y1, x2, y2, x)') {
    const r = calculate(input, mode);
    const kind = r.extrapolated ? 'Extrapolation' : 'Interpolation';
    if (mode === 'Lerp (a, b, t)') {
      return ['Lerp result      : ' + fmt(r.result, 6), 'Parameter t      : ' + fmt(r.t, 6) + ' (' + kind + ')'].join('\n');
    }
    if (mode === 'Inverse Lerp (a, b, value)') {
      return ['Parameter t      : ' + fmt(r.t, 6) + ' (' + fmt(r.t * 100, 2) + '%)', 'Status           : ' + kind].join('\n');
    }
    return [
      'Interpolated y   : ' + fmt(r.y, 6),
      'Fraction t       : ' + fmt(r.t, 6) + ' (' + kind + ')',
      'Slope            : ' + fmt(r.slope, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "0, 32, 100, 212, 25",
      modes: ["Interpolate Y at X (x1, y1, x2, y2, x)","Lerp (a, b, t)","Inverse Lerp (a, b, value)"],
      code: true,
      placeholder: "Enter \"x1, y1, x2, y2, x\" (e.g., 0, 32, 100, 212, 25)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
