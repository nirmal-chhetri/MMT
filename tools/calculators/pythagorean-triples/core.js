(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pythagorean-triples"] = factory();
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

  function gcd(a, b) { let x = Math.abs(a), y = Math.abs(b); while (y) { const r = x % y; x = y; y = r; } return x; }
  function calculate(input, mode = 'Euclid Generator (m > n > 0)') {
    const t = checkStr(input, 'Enter "m, n" (e.g., 2, 1) or "a, b, c" in Verify mode.');
    if (mode === 'Verify Triple (a, b, c)') {
      const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 positive integers: "a, b, c".').sort((x, y) => x - y);
      if (![a, b, c].every(v => Number.isInteger(v) && v > 0)) throw new Error('All three values must be positive integers.');
      const valid = a * a + b * b === c * c;
      const primitive = valid && gcd(gcd(a, b), c) === 1;
      return { mode, a, b, c, valid, primitive };
    }
    const [m, n] = parseNums(t, 2, 2, 'Enter 2 integers "m, n" with m > n > 0.');
    if (!Number.isInteger(m) || !Number.isInteger(n) || n <= 0 || m <= n || m > 1e6) throw new Error('Require integers 0 < n < m <= 1,000,000.');
    const a = m * m - n * n, b = 2 * m * n, c = m * m + n * n;
    const sides = [a, b, c].sort((x, y) => x - y);
    const primitive = gcd(m, n) === 1 && ((m - n) % 2 === 1);
    return { mode, m, n, a: sides[0], b: sides[1], c: sides[2], primitive };
  }
  function format(input, mode = 'Euclid Generator (m > n > 0)') {
    const r = calculate(input, mode);
    if (mode === 'Verify Triple (a, b, c)') {
      return ['Sides (a, b, c)  : (' + r.a + ', ' + r.b + ', ' + r.c + ')', 'Pythagorean?     : ' + (r.valid ? 'Yes (' + (r.primitive ? 'Primitive' : 'Non-primitive') + ')' : 'No (' + (r.a * r.a + r.b * r.b) + ' ≠ ' + (r.c * r.c) + ')')].join('\n');
    }
    return ['Triple (a, b, c) : (' + r.a + ', ' + r.b + ', ' + r.c + ')', 'Check            : ' + r.a + '² + ' + r.b + '² = ' + r.c + '²', 'Primitive        : ' + (r.primitive ? 'Yes' : 'No (scaled)')].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 1",
      modes: ["Euclid Generator (m > n > 0)","Verify Triple (a, b, c)"],
      code: true,
      placeholder: "Enter \"m, n\" (integers m > n > 0, e.g., 2, 1) or \"a, b, c\" to verify…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
