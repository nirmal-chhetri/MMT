(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["modular-inverse"] = factory();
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
    let r0 = a, r1 = b, s0 = 1n, s1 = 0n, t0 = 0n, t1 = 1n;
    while (r1 !== 0n) {
      const q = r0 / r1;
      [r0, r1] = [r1, r0 - q * r1];
      [s0, s1] = [s1, s0 - q * s1];
      [t0, t1] = [t1, t0 - q * t1];
    }
    return { g: r0, x: s0, y: t0 };
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter two integers "a, m" (e.g., 17, 3120).');
    const parts = t.split(/[\n,;]+/).map(p => p.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Enter 2 integers: "a, m".');
    for (const p of parts) if (!/^[+-]?\d+$/.test(p) || p.length > 40) throw new Error('Invalid integer: "' + p + '".');
    const a = BigInt(parts[0]), m = BigInt(parts[1]);
    if (m <= 1n) throw new Error('Modulus m must be an integer >= 2.');
    const aNorm = ((a % m) + m) % m;
    const { g, x, y } = egcd(aNorm, m);
    if (g !== 1n) throw new Error('No inverse exists: gcd(' + a + ', ' + m + ') = ' + g + ' ≠ 1.');
    const inv = ((x % m) + m) % m;
    return { a: a.toString(), m: m.toString(), inverse: inv.toString(), bezoutX: x.toString(), bezoutY: y.toString() };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Modular inverse  : ' + r.inverse + ' (mod ' + r.m + ')',
      'Verification     : (' + r.a + ' × ' + r.inverse + ') mod ' + r.m + ' = 1',
      'Bézout coeffs    : x = ' + r.bezoutX + ', y = ' + r.bezoutY
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "17, 3120",
      modes: ["Extended Euclidean Inverse"],
      code: true,
      placeholder: "Enter two integers \"a, m\" (e.g., 17, 3120)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
