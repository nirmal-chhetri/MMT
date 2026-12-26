(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["antilog-calc"] = factory();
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
    const t = checkStr(input, 'Enter "y" or "y, base" (e.g., 3, 10).');
    const [y, base = 10] = parseNums(t, 1, 2, 'Enter 1 or 2 numbers: "y" or "y, base".');
    if (base <= 0) throw new Error('Base must be greater than 0.');
    const value = cz(Math.pow(base, y));
    if (!Number.isFinite(value)) throw new Error('Result overflows finite floating-point range.');
    const exp10 = Math.pow(10, y);
    const expE = Math.exp(y);
    const exp2 = Math.pow(2, y);
    return {
      y, base, value,
      antilog10: Number.isFinite(exp10) ? cz(exp10) : null,
      antilogE: Number.isFinite(expE) ? cz(expE) : null,
      antilog2: Number.isFinite(exp2) ? cz(exp2) : null
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'antilog_' + fmt(r.base, 4) + '(' + fmt(r.y, 4) + ') : ' + fmt(r.value, 8),
      '10^y             : ' + (r.antilog10 === null ? 'Overflow' : fmt(r.antilog10, 8)),
      'e^y              : ' + (r.antilogE === null ? 'Overflow' : fmt(r.antilogE, 8)),
      '2^y              : ' + (r.antilog2 === null ? 'Overflow' : fmt(r.antilog2, 8))
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3, 10",
      modes: ["Antilogarithm"],
      code: true,
      placeholder: "Enter \"y\" or \"y, base\" (e.g., 3, 10 or 2.5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
