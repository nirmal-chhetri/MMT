(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["log-calculator"] = factory();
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
    const t = checkStr(input, 'Enter "x" or "x, base" (e.g., 1024, 2).');
    const [x, base = 10] = parseNums(t, 1, 2, 'Enter 1 or 2 numbers: "x" or "x, base".');
    if (x <= 0) throw new Error('Argument x must be greater than 0.');
    if (base <= 0 || base === 1) throw new Error('Logarithm base must be > 0 and not equal to 1.');
    const ln = cz(Math.log(x));
    const log10 = cz(Math.log10(x));
    const log2 = cz(Math.log2(x));
    const logBase = base === 10 ? log10 : base === 2 ? log2 : cz(ln / Math.log(base));
    return { x, base, logBase, ln, log10, log2 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'log_' + fmt(r.base, 4) + '(' + fmt(r.x, 6) + ')  : ' + fmt(r.logBase, 8),
      'ln(x) [base e]   : ' + fmt(r.ln, 8),
      'log10(x)         : ' + fmt(r.log10, 8),
      'log2(x)          : ' + fmt(r.log2, 8)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1024, 2",
      modes: ["Logarithm"],
      code: true,
      placeholder: "Enter \"x\" or \"x, base\" (e.g., 1024, 2 or 100)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
