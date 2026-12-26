(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sinh-cosh-tanh"] = factory();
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

  function calculate(input, mode = 'Forward (sinh, cosh, tanh)') {
    const t = checkStr(input, 'Enter a real number x (e.g., 1).');
    const [x] = parseNums(t, 1, 1, 'Enter 1 real number x.');
    if (mode.startsWith('Inverse')) {
      return {
        mode, x, asinh: cz(Math.asinh(x)),
        acosh: x >= 1 ? cz(Math.acosh(x)) : null,
        atanh: x > -1 && x < 1 ? cz(Math.atanh(x)) : null
      };
    }
    const sh = cz(Math.sinh(x)), ch = cz(Math.cosh(x)), th = cz(Math.tanh(x));
    if (!Number.isFinite(sh) || !Number.isFinite(ch)) throw new Error('Input magnitude overflows hyperbolic functions.');
    return { mode, x, sinh: sh, cosh: ch, tanh: th, sech: cz(1 / ch), csch: sh !== 0 ? cz(1 / sh) : null };
  }
  function format(input, mode = 'Forward (sinh, cosh, tanh)') {
    const r = calculate(input, mode);
    if (mode.startsWith('Inverse')) {
      return [
        'asinh(x)         : ' + fmt(r.asinh, 8),
        'acosh(x)         : ' + (r.acosh === null ? 'Undefined (need x >= 1)' : fmt(r.acosh, 8)),
        'atanh(x)         : ' + (r.atanh === null ? 'Undefined (need |x| < 1)' : fmt(r.atanh, 8))
      ].join('\n');
    }
    return [
      'sinh(x)          : ' + fmt(r.sinh, 8),
      'cosh(x)          : ' + fmt(r.cosh, 8),
      'tanh(x)          : ' + fmt(r.tanh, 8),
      'sech(x)          : ' + fmt(r.sech, 8)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1",
      modes: ["Forward (sinh, cosh, tanh)","Inverse (asinh, acosh, atanh)"],
      code: true,
      placeholder: "Enter real number x (e.g., 1 or 0.5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
