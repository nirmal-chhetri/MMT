(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["polar-cartesian"] = factory();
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

  const cleanTrig = n => (Math.abs(n) < 1e-12 ? 0 : cz(n));
  function calculate(input, mode = 'Cartesian (x, y) → Polar') {
    const t = checkStr(input, 'Enter "x, y" (e.g., 3, 4) or "r, angle".');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 numbers: "x, y" or "r, angle".');
    if (mode === 'Polar (r, θ°) → Cartesian' || mode === 'Polar (r, θ rad) → Cartesian') {
      const r = a;
      const rad = mode.includes('rad') ? b : (b * Math.PI) / 180;
      const deg = mode.includes('rad') ? (b * 180) / Math.PI : b;
      const x = cleanTrig(r * Math.cos(rad));
      const y = cleanTrig(r * Math.sin(rad));
      return { mode, x, y, r: cz(r), thetaDeg: cz(deg), thetaRad: cz(rad) };
    }
    const x = a, y = b;
    const r = cz(Math.hypot(x, y));
    const thetaRad = cz(Math.atan2(y, x));
    const thetaDeg = cz((thetaRad * 180) / Math.PI);
    return { mode, x, y, r, thetaDeg, thetaRad };
  }
  function format(input, mode = 'Cartesian (x, y) → Polar') {
    const r = calculate(input, mode);
    return [
      'Cartesian (x, y) : (' + fmt(r.x, 6) + ', ' + fmt(r.y, 6) + ')',
      'Radius (r)       : ' + fmt(r.r, 6),
      'Angle (degrees)  : ' + fmt(r.thetaDeg, 6) + '°',
      'Angle (radians)  : ' + fmt(r.thetaRad, 6) + ' rad'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3, 4",
      modes: ["Cartesian (x, y) → Polar","Polar (r, θ°) → Cartesian","Polar (r, θ rad) → Cartesian"],
      code: true,
      placeholder: "Enter \"x, y\" (or \"r, angle\" in Polar modes)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
