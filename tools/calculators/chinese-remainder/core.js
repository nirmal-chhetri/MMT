(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["chinese-remainder"] = factory();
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

  function egcd(a, b) {
    let r0 = a, r1 = b, s0 = 1n, s1 = 0n;
    while (r1 !== 0n) { const q = r0 / r1; [r0, r1] = [r1, r0 - q * r1]; [s0, s1] = [s1, s0 - q * s1]; }
    return { g: r0, x: s0 };
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter congruences "remainder, modulus" one per line (e.g., 2, 3).');
    const lines = t.split(/[\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 2 || lines.length > 30) throw new Error('Enter between 2 and 30 congruences.');
    let curR = 0n, curM = 1n;
    for (const ln of lines) {
      const p = ln.split(/[:,\s]+/).filter(Boolean);
      if (p.length !== 2 || !/^[+-]?\d+$/.test(p[0]) || !/^[+-]?\d+$/.test(p[1])) throw new Error('Each line must be "remainder, modulus" integers ("' + ln + '").');
      const r = BigInt(p[0]), m = BigInt(p[1]);
      if (m <= 0n) throw new Error('Every modulus must be > 0.');
      const { g, x } = egcd(curM, m);
      const diff = r - curR;
      if (diff % g !== 0n) throw new Error('System has no solution (incompatible moduli).');
      const lcm = (curM / g) * m;
      const k = ((diff / g) * x) % (m / g);
      curR = ((curR + curM * k) % lcm + lcm) % lcm;
      curM = lcm;
    }
    return { equations: lines.length, x: curR.toString(), modulus: curM.toString() };
  }
  function format(input) {
    const r = calculate(input);
    return ['Smallest x >= 0  : ' + r.x, 'Combined modulus : ' + r.modulus, 'General solution : x ≡ ' + r.x + ' (mod ' + r.modulus + ')'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 3\n3, 5\n2, 7",
      modes: ["Solve CRT System"],
      code: true,
      placeholder: "One congruence per line as \"remainder, modulus\" (e.g., 2, 3)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
