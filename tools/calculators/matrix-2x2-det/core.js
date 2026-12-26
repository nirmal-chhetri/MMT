(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["matrix-2x2-det"] = factory();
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
    const t = checkStr(input, 'Enter 4 matrix entries "a, b, c, d" (e.g., 4, 7, 2, 6).');
    const [a, b, c, d] = parseNums(t, 4, 4, 'Enter 4 numbers row-major: "a, b, c, d".');
    const det = cz(a * d - b * c);
    const trace = cz(a + d);
    const invertible = Math.abs(det) > 1e-12;
    const inverse = invertible ? [[cz(d / det), cz(-b / det)], [cz(-c / det), cz(a / det)]] : null;
    return { matrix: [[a, b], [c, d]], det, trace, invertible, inverse };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Determinant      : ' + fmt(r.det, 6),
      'Trace            : ' + fmt(r.trace, 6),
      'Invertible       : ' + (r.invertible ? 'Yes' : 'No (singular)')
    ];
    if (r.inverse) {
      lines.push(
        'Inverse row 1    : [' + fmt(r.inverse[0][0], 6) + ', ' + fmt(r.inverse[0][1], 6) + ']',
        'Inverse row 2    : [' + fmt(r.inverse[1][0], 6) + ', ' + fmt(r.inverse[1][1], 6) + ']'
      );
    }
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "4, 7, 2, 6",
      modes: ["Determinant & Inverse"],
      code: true,
      placeholder: "Enter 4 entries row-major \"a, b, c, d\" (e.g., 4, 7, 2, 6)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
