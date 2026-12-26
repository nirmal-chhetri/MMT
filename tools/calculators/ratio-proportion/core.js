(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ratio-proportion"] = factory();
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
  function calculate(input, mode = 'Solve a : b = c : x') {
    const t = checkStr(input, 'Enter "a, b, c" (e.g., 3, 4, 15) or "a, b" in Simplify mode.');
    if (mode === 'Simplify Ratio (a, b)') {
      const [a, b] = parseNums(t, 2, 2, 'Enter 2 integers: "a, b".');
      if (!Number.isInteger(a) || !Number.isInteger(b) || a === 0 || b === 0) throw new Error('Enter two non-zero integers.');
      const g = gcd(a, b);
      return { mode, a, b, simplifiedA: a / g, simplifiedB: b / g, decimal: cz(a / b) };
    }
    const [a, b, c] = parseNums(t, 3, 3, 'Enter 3 values: "a, b, c" for a : b = c : x.');
    if (a === 0) throw new Error('a cannot be 0 in proportion a : b = c : x.');
    const x = cz((b * c) / a);
    return { mode, a, b, c, x, scaleFactor: cz(c / a) };
  }
  function format(input, mode = 'Solve a : b = c : x') {
    const r = calculate(input, mode);
    if (mode === 'Simplify Ratio (a, b)') {
      return ['Simplified ratio : ' + r.simplifiedA + ' : ' + r.simplifiedB, 'Decimal (a/b)    : ' + fmt(r.decimal, 6)].join('\n');
    }
    return ['Proportion       : ' + fmt(r.a, 4) + ' : ' + fmt(r.b, 4) + ' = ' + fmt(r.c, 4) + ' : ' + fmt(r.x, 6), 'Solved x         : ' + fmt(r.x, 6), 'Scale factor c/a : ' + fmt(r.scaleFactor, 6) + '×'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3, 4, 15",
      modes: ["Solve a : b = c : x","Simplify Ratio (a, b)"],
      code: true,
      placeholder: "Enter \"a, b, c\" to solve x in a:b = c:x (or \"a, b\" to simplify)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
