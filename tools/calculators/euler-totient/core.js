(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["euler-totient"] = factory();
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
    const t = checkStr(input, 'Enter a positive integer n (e.g., 36).').replace(/,/g, '');
    if (!/^\+?\d+$/.test(t)) throw new Error('Enter a positive integer.');
    const n = Number(t);
    if (!Number.isSafeInteger(n) || n < 1 || n > 1e12) throw new Error('n must be an integer between 1 and 1,000,000,000,000.');
    let rem = n, phi = n;
    const primes = [];
    for (let p = 2; p * p <= rem; p += (p === 2 ? 1 : 2)) {
      if (rem % p === 0) {
        primes.push(p);
        while (rem % p === 0) rem /= p;
        phi -= phi / p;
      }
    }
    if (rem > 1) { primes.push(rem); phi -= phi / rem; }
    phi = Math.round(phi);
    return { n, phi, distinctPrimes: primes, densityPct: cz((phi / n) * 100) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'φ(' + r.n + ')'.padEnd(Math.max(1, 14 - String(r.n).length)) + ' : ' + r.phi,
      'Distinct primes  : ' + (r.distinctPrimes.length ? r.distinctPrimes.join(', ') : 'None (n = 1)'),
      'Coprime density  : ' + fmt(r.densityPct, 4) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "36",
      modes: ["Compute φ(n)"],
      code: true,
      placeholder: "Enter a positive integer up to 1000000000000 (e.g., 36)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
