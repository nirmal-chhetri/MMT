(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["golden-ratio-calc"] = factory();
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

  const PHI = (1 + Math.sqrt(5)) / 2;
  function calculate(input, mode = 'From Total (a + b)') {
    const t = checkStr(input, 'Enter a positive length (e.g., 100).');
    const [val] = parseNums(t, 1, 1, 'Enter 1 positive length.');
    if (val <= 0) throw new Error('Length must be greater than 0.');
    let a, b, total;
    if (mode === 'From Longer Part (a)') { a = val; b = cz(a / PHI); total = cz(a + b); }
    else if (mode === 'From Shorter Part (b)') { b = val; a = cz(b * PHI); total = cz(a + b); }
    else { total = val; a = cz(total / PHI); b = cz(total - a); }
    return { mode, phi: PHI, total, longerA: a, shorterB: b };
  }
  function format(input, mode = 'From Total (a + b)') {
    const r = calculate(input, mode);
    return [
      'Total (a + b)    : ' + fmt(r.total, 6),
      'Longer part (a)  : ' + fmt(r.longerA, 6) + ' (61.8034%)',
      'Shorter part (b) : ' + fmt(r.shorterB, 6) + ' (38.1966%)',
      'Golden ratio φ   : ' + r.phi.toFixed(10)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "100",
      modes: ["From Total (a + b)","From Longer Part (a)","From Shorter Part (b)"],
      code: true,
      placeholder: "Enter positive length (e.g., 100)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
