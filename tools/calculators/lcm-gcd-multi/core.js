(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lcm-gcd-multi"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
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
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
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

  function gcdBig(a, b) {
    let x = a < 0n ? -a : a, y = b < 0n ? -b : b;
    while (y !== 0n) { const r = x % y; x = y; y = r; }
    return x;
  }
  function lcmBig(a, b) {
    if (a === 0n || b === 0n) return 0n;
    const x = a < 0n ? -a : a, y = b < 0n ? -b : b;
    return (x / gcdBig(x, y)) * y;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter 2 to 50 integers (e.g., 12, 18, 24, 36).');
    const tokens = t.split(/[\s,;]+/).filter(Boolean);
    if (tokens.length < 2 || tokens.length > 50) throw new Error('Enter between 2 and 50 integers.');
    const nums = tokens.map(tok => {
      if (!/^[+-]?\d+$/.test(tok)) throw new Error('Invalid integer: "' + tok + '".');
      if (tok.replace(/^[+-]/, '').length > 18) throw new Error('Integers must be at most 18 digits.');
      return BigInt(tok);
    });
    const g = nums.reduce((acc, v) => gcdBig(acc, v), 0n);
    const l = nums.reduce((acc, v) => lcmBig(acc, v));
    return {
      count: nums.length,
      values: nums.map(x => x.toString()),
      gcd: g.toString(),
      lcm: l.toString(),
      coprime: g === 1n
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Numbers (' + r.count + ')      : ' + r.values.join(', '),
      'GCD / GCF        : ' + r.gcd + (r.coprime ? ' (coprime)' : ''),
      'LCM              : ' + r.lcm
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "12, 18, 24, 36",
      modes: ["GCD & LCM"],
      code: true,
      placeholder: "Enter 2 to 50 integers separated by commas or spaces (e.g., 12, 18, 24, 36)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
