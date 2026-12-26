(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["prime-checker"] = factory();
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

  function modPow(base, exp, mod) {
    let res = 1n, b = ((base % mod) + mod) % mod, e = exp;
    while (e > 0n) {
      if (e & 1n) res = (res * b) % mod;
      e >>= 1n;
      b = (b * b) % mod;
    }
    return res;
  }
  function isPrimeBig(n) {
    if (n < 2n) return false;
    const small = [2n, 3n, 5n, 7n, 11n, 13n, 17n, 19n, 23n, 29n, 31n, 37n];
    for (const p of small) {
      if (n === p) return true;
      if (n % p === 0n) return false;
    }
    let d = n - 1n, s = 0;
    while ((d & 1n) === 0n) { d >>= 1n; s++; }
    for (const a of small) {
      if (a >= n) continue;
      let x = modPow(a, d, n);
      if (x === 1n || x === n - 1n) continue;
      let pass = false;
      for (let r = 1; r < s; r++) {
        x = (x * x) % n;
        if (x === n - 1n) { pass = true; break; }
      }
      if (!pass) return false;
    }
    return true;
  }
  function smallFactor(n) {
    if (n < 2n) return null;
    if (n % 2n === 0n) return 2n;
    if (n % 3n === 0n) return 3n;
    for (let i = 5n; i * i <= n && i <= 1000000n; i += 6n) {
      if (n % i === 0n) return i;
      if (n % (i + 2n) === 0n) return i + 2n;
    }
    return null;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter an integer (e.g., 104729).').replace(/,/g, '');
    if (!/^[+-]?\d+$/.test(t)) throw new Error('Enter a valid integer.');
    const n = BigInt(t);
    if (n < -9007199254740991n || n > 9007199254740991n) throw new Error('Integer must be within ±9,007,199,254,740,991.');
    const num = cz(Number(n));
    const isPrime = isPrimeBig(n);
    const status = n < 2n ? 'Neither (< 2)' : (isPrime ? 'Prime' : 'Composite');
    const smallestFactor = !isPrime && n >= 4n ? smallFactor(n) : null;
    let prev = n > 2n ? n - 1n : null;
    while (prev !== null && prev >= 2n && !isPrimeBig(prev)) prev--;
    if (prev !== null && prev < 2n) prev = null;
    let next = n < 2n ? 2n : n + 1n;
    while (!isPrimeBig(next)) next++;
    return {
      value: num, isPrime, status,
      smallestFactor: smallestFactor !== null ? Number(smallestFactor) : null,
      previousPrime: prev !== null ? Number(prev) : null,
      nextPrime: Number(next)
    };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Number           : ' + r.value,
      'Classification   : ' + r.status
    ];
    if (r.smallestFactor !== null) lines.push('Smallest factor  : ' + r.smallestFactor + ' (' + r.smallestFactor + ' × ' + (r.value / r.smallestFactor) + ')');
    lines.push('Previous prime   : ' + (r.previousPrime === null ? 'None' : r.previousPrime));
    lines.push('Next prime       : ' + r.nextPrime);
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "104729",
      modes: ["Check Primality"],
      code: true,
      placeholder: "Enter an integer up to 9007199254740991 (e.g., 104729)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
