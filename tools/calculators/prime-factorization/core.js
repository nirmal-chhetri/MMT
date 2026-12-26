(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["prime-factorization"] = factory();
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
    const t = checkStr(input, 'Enter an integer >= 2 (e.g., 360).').replace(/,/g, '');
    if (!/^\+?\d+$/.test(t)) throw new Error('Enter a positive integer.');
    const n = Number(t);
    if (!Number.isSafeInteger(n) || n < 2 || n > 1e12) throw new Error('Integer must be between 2 and 1,000,000,000,000.');
    let rem = n;
    const factors = [];
    const pushFactor = p => {
      let exp = 0;
      while (rem % p === 0) { rem /= p; exp++; }
      if (exp > 0) factors.push({ prime: p, exp });
    };
    pushFactor(2);
    pushFactor(3);
    for (let d = 5; d * d <= rem; d += 6) {
      if (rem % d === 0) pushFactor(d);
      if (rem % (d + 2) === 0) pushFactor(d + 2);
    }
    if (rem > 1) factors.push({ prime: rem, exp: 1 });
    const expanded = [];
    let divisorCount = 1, divisorSum = 1;
    for (const f of factors) {
      for (let i = 0; i < f.exp; i++) expanded.push(f.prime);
      divisorCount *= (f.exp + 1);
      divisorSum *= (Math.pow(f.prime, f.exp + 1) - 1) / (f.prime - 1);
    }
    const canonical = factors.map(f => (f.exp === 1 ? String(f.prime) : f.prime + '^' + f.exp)).join(' × ');
    return { n, isPrime: factors.length === 1 && factors[0].exp === 1, factors, expanded, canonical, divisorCount, divisorSum: cz(Math.round(divisorSum)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Integer          : ' + r.n + (r.isPrime ? ' (prime)' : ''),
      'Canonical form   : ' + r.canonical,
      'Expanded         : ' + r.expanded.join(' × '),
      'Distinct primes  : ' + r.factors.length,
      'Divisor count    : ' + r.divisorCount,
      'Sum of divisors  : ' + r.divisorSum
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "360",
      modes: ["Factor Integer"],
      code: true,
      placeholder: "Enter an integer from 2 to 1000000000000 (e.g., 360)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
