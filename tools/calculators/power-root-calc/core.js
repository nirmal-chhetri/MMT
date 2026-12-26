(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["power-root-calc"] = factory();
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

  function calculate(input, mode = 'Power (base, exponent)') {
    const t = checkStr(input, 'Enter "base, exponent" (e.g., 2, 10) or "value, rootIndex".');
    const [x, y] = parseNums(t, 2, 2, 'Enter 2 numbers: "base, exponent" or "value, rootIndex".');
    if (mode === 'Nth Root (value, rootIndex)') {
      if (y === 0) throw new Error('Root index cannot be 0.');
      let res;
      if (x < 0) {
        if (Number.isInteger(y) && Math.abs(y) % 2 === 1) {
          res = -Math.pow(-x, 1 / y);
        } else {
          throw new Error('Even or fractional root of a negative number is not real.');
        }
      } else {
        res = Math.pow(x, 1 / y);
      }
      if (!Number.isFinite(res)) throw new Error('Result overflows finite floating-point range.');
      return { mode, value: x, rootIndex: y, result: cz(res) };
    }
    const res = Math.pow(x, y);
    if (!Number.isFinite(res)) throw new Error('Result is undefined or overflows finite range.');
    return { mode, base: x, exponent: y, result: cz(res) };
  }
  function format(input, mode = 'Power (base, exponent)') {
    const r = calculate(input, mode);
    if (mode === 'Nth Root (value, rootIndex)') {
      return [
        'Expression       : (' + fmt(r.value) + ')^(1/' + fmt(r.rootIndex) + ')',
        'Real Nth root    : ' + fmt(r.result, 8)
      ].join('\n');
    }
    return [
      'Expression       : (' + fmt(r.base) + ')^(' + fmt(r.exponent) + ')',
      'Result           : ' + fmt(r.result, 8)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 10",
      modes: ["Power (base, exponent)","Nth Root (value, rootIndex)"],
      code: true,
      placeholder: "Enter \"base, exponent\" or \"value, rootIndex\" (e.g., 2, 10 or -27, 3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
