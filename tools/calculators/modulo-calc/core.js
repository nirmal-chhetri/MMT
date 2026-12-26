(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["modulo-calc"] = factory();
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

  function egcd(a, b) {
    let oldR = a, r = b, oldS = 1n, s = 0n;
    while (r !== 0n) {
      const q = oldR / r;
      [oldR, r] = [r, oldR - q * r];
      [oldS, s] = [s, oldS - q * s];
    }
    return { g: oldR < 0n ? -oldR : oldR, x: oldR < 0n ? -oldS : oldS };
  }
  function modPow(base, exp, mod) {
    let res = 1n % mod, b = ((base % mod) + mod) % mod, e = exp;
    while (e > 0n) {
      if (e & 1n) res = (res * b) % mod;
      e >>= 1n;
      b = (b * b) % mod;
    }
    return res;
  }
  function parseBigInts(t, count, usage) {
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== count) throw new Error(usage);
    return parts.map(p => {
      if (!/^[+-]?\d+$/.test(p)) throw new Error('Invalid integer: "' + p + '".');
      if (p.replace(/^[+-]/, '').length > 40) throw new Error('Integers must be at most 40 digits.');
      return BigInt(p);
    });
  }
  function calculate(input, mode = 'Remainder (a mod m)') {
    const t = checkStr(input, 'Enter "a, m" (e.g., 127, 13) or "a, b, m" for Modular Power.');
    if (mode === 'Modular Power (a^b mod m)') {
      const [a, b, m] = parseBigInts(t, 3, 'Enter 3 integers: "a, b, m".');
      if (m <= 0n || b < 0n) throw new Error('Exponent b must be >= 0 and modulus m > 0.');
      const result = modPow(a, b, m);
      return { mode, a: a.toString(), b: b.toString(), m: m.toString(), result: result.toString() };
    }
    const [a, m] = parseBigInts(t, 2, 'Enter 2 integers: "a, m".');
    if (m === 0n) throw new Error('Modulus m cannot be 0.');
    const absM = m < 0n ? -m : m;
    const euclidean = ((a % absM) + absM) % absM;
    const truncated = a % m;
    const quotient = (a - euclidean) / absM;
    if (mode === 'Modular Inverse (a^-1 mod m)') {
      if (m < 0n) throw new Error('Modulus m must be > 0 for modular inverse.');
      const { g, x } = egcd(((a % m) + m) % m, m);
      if (g !== 1n) throw new Error('No modular inverse exists because gcd(' + a + ', ' + m + ') = ' + g + ' ≠ 1.');
      const inv = ((x % m) + m) % m;
      return { mode, a: a.toString(), m: m.toString(), inverse: inv.toString(), check: ((a * inv) % m + m) % m === 1n };
    }
    return { mode, a: a.toString(), m: m.toString(), euclidean: euclidean.toString(), truncated: truncated.toString(), quotient: quotient.toString() };
  }
  function format(input, mode = 'Remainder (a mod m)') {
    const r = calculate(input, mode);
    if (mode === 'Modular Power (a^b mod m)') {
      return ['Expression       : ' + r.a + '^' + r.b + ' mod ' + r.m, 'Result           : ' + r.result].join('\n');
    }
    if (mode === 'Modular Inverse (a^-1 mod m)') {
      return ['Expression       : ' + r.a + '^-1 mod ' + r.m, 'Modular inverse  : ' + r.inverse, 'Verification     : (' + r.a + ' × ' + r.inverse + ') mod ' + r.m + ' = 1'].join('\n');
    }
    return [
      'Expression       : ' + r.a + ' mod ' + r.m,
      'Euclidean mod    : ' + r.euclidean + ' (0 <= r < |m|)',
      'Truncated (%)    : ' + r.truncated,
      'Euclidean quot.  : ' + r.quotient
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "127, 13",
      modes: ["Remainder (a mod m)","Modular Power (a^b mod m)","Modular Inverse (a^-1 mod m)"],
      code: true,
      placeholder: "Enter \"a, m\" (or \"a, b, m\" for Modular Power)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
