(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["coulombs-law"] = factory();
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

  const K = 8.9875517923e9;
  function calculate(input, mode = 'Charges in µC & Distance in m') {
    const t = checkStr(input, 'Enter "q1, q2, distance_m" (e.g., 2, -3, 0.5).');
    const [q1In, q2In, r] = parseNums(t, 3, 3, 'Enter 3 values: "q1, q2, distance_m".');
    if (r <= 0) throw new Error('Distance r must be greater than 0.');
    const scale = mode.includes('µC') ? 1e-6 : 1;
    const q1 = q1In * scale, q2 = q2In * scale;
    const signedF = cz((K * q1 * q2) / (r * r));
    const magnitude = cz(Math.abs(signedF));
    const interaction = signedF === 0 ? 'Neutral (zero force)' : signedF < 0 ? 'Attractive (opposite signs)' : 'Repulsive (like signs)';
    return { mode, q1C: q1, q2C: q2, distanceM: r, forceMagnitudeN: magnitude, signedForceN: signedF, interaction };
  }
  function format(input, mode = 'Charges in µC & Distance in m') {
    const r = calculate(input, mode);
    return [
      'Force magnitude  : ' + fmt(r.forceMagnitudeN, 6) + ' N',
      'Interaction      : ' + r.interaction,
      'Separation (r)   : ' + fmt(r.distanceM, 6) + ' m'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, -3, 0.5",
      modes: ["Charges in µC & Distance in m","Charges in C & Distance in m"],
      code: true,
      placeholder: "Enter \"q1, q2, distance_m\" (e.g., 2, -3, 0.5 in µC)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
