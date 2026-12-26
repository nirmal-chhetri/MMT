(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["matrix-3x3-det"] = factory();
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
    const t = checkStr(input, 'Enter 9 matrix entries row-major (e.g., 1, 2, 3, 0, 1, 4, 5, 6, 0).');
    const [a, b, c, d, e, f, g, h, i] = parseNums(t, 9, 9, 'Enter 9 numbers row-major for the 3×3 matrix.');
    const c00 = e * i - f * h, c01 = -(d * i - f * g), c02 = d * h - e * g;
    const c10 = -(b * i - c * h), c11 = a * i - c * g, c12 = -(a * h - b * g);
    const c20 = b * f - c * e, c21 = -(a * f - c * d), c22 = a * e - b * d;
    const det = cz(a * c00 + b * c01 + c * c02);
    const trace = cz(a + e + i);
    const invertible = Math.abs(det) > 1e-12;
    const inverse = invertible ? [
      [cz(c00 / det), cz(c10 / det), cz(c20 / det)],
      [cz(c01 / det), cz(c11 / det), cz(c21 / det)],
      [cz(c02 / det), cz(c12 / det), cz(c22 / det)]
    ] : null;
    return { det, trace, invertible, inverse };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Determinant      : ' + fmt(r.det, 6),
      'Trace            : ' + fmt(r.trace, 6),
      'Invertible       : ' + (r.invertible ? 'Yes' : 'No (singular)')
    ];
    if (r.inverse) {
      r.inverse.forEach((row, idx) => {
        lines.push('Inverse row ' + (idx + 1) + '    : [' + row.map(v => fmt(v, 6)).join(', ') + ']');
      });
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1, 2, 3\n0, 1, 4\n5, 6, 0",
      modes: ["Determinant & Inverse"],
      code: true,
      placeholder: "Enter 9 numbers row-major (e.g., 1, 2, 3 / 0, 1, 4 / 5, 6, 0)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
