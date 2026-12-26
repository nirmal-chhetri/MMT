(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["law-of-cosines"] = factory();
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

  const clamp = x => Math.max(-1, Math.min(1, x));
  const toDeg = r => (r * 180) / Math.PI;
  function calculate(input, mode = 'SAS: Find Side c (a, b, angleC°)') {
    const t = checkStr(input, 'Enter "a, b, angleC°" (e.g., 8, 11, 37) or "a, b, c" in SSS mode.');
    const [p1, p2, p3] = parseNums(t, 3, 3, 'Enter 3 positive values for the Law of Cosines.');
    if (p1 <= 0 || p2 <= 0 || p3 <= 0) throw new Error('All inputs must be greater than 0.');
    let a, b, c, A, B, C;
    if (mode === 'SSS: Find Angles (a, b, c)') {
      a = p1; b = p2; c = p3;
      if (a + b <= c || a + c <= b || b + c <= a) throw new Error('Sides violate the triangle inequality.');
      A = toDeg(Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))));
      B = toDeg(Math.acos(clamp((a * a + c * c - b * b) / (2 * a * c))));
      C = 180 - A - B;
    } else {
      a = p1; b = p2; C = p3;
      if (C >= 180) throw new Error('Included angle C must be strictly between 0° and 180°.');
      c = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos((C * Math.PI) / 180)));
      A = toDeg(Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c))));
      B = 180 - A - C;
    }
    const area = cz(0.5 * a * b * Math.sin((C * Math.PI) / 180));
    return { mode, a: cz(a), b: cz(b), c: cz(c), angleA: cz(A), angleB: cz(B), angleC: cz(C), area };
  }
  function format(input, mode = 'SAS: Find Side c (a, b, angleC°)') {
    const r = calculate(input, mode);
    return [
      'Sides (a, b, c)  : ' + fmt(r.a, 4) + ', ' + fmt(r.b, 4) + ', ' + fmt(r.c, 6),
      'Angles (A, B, C) : ' + fmt(r.angleA, 4) + '°, ' + fmt(r.angleB, 4) + '°, ' + fmt(r.angleC, 4) + '°',
      'Triangle area    : ' + fmt(r.area, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "8, 11, 37",
      modes: ["SAS: Find Side c (a, b, angleC°)","SSS: Find Angles (a, b, c)"],
      code: true,
      placeholder: "Enter \"a, b, angleC°\" (SAS) or \"a, b, c\" (SSS)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
