(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["projectile-motion"] = factory();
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
    const t = checkStr(input, 'Enter "speed_m_s, angle_deg" (optional: initialHeight_m, g), e.g., 20, 45.');
    const [v0, angleDeg, h0 = 0, g = 9.80665] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "speed, angleDeg, initialHeight, g".');
    if (v0 < 0 || h0 < 0 || g <= 0 || angleDeg < -90 || angleDeg > 90) {
      throw new Error('Speed/height must be >= 0, g > 0, and launch angle in [-90°, 90°].');
    }
    const rad = (angleDeg * Math.PI) / 180;
    const vx = Math.abs(Math.cos(rad)) < 1e-12 ? 0 : cz(v0 * Math.cos(rad));
    const vy = Math.abs(Math.sin(rad)) < 1e-12 ? 0 : cz(v0 * Math.sin(rad));
    const disc = vy * vy + 2 * g * h0;
    const flightTime = cz((vy + Math.sqrt(Math.max(0, disc))) / g);
    const maxHeight = cz(h0 + (vy > 0 ? (vy * vy) / (2 * g) : 0));
    const range = cz(vx * flightTime);
    const impactVy = vy - g * flightTime;
    const impactSpeed = cz(Math.hypot(vx, impactVy));
    return { v0, angleDeg, h0, g, vx, vy, flightTime, maxHeight, range, impactSpeed };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Initial velocity : vx = ' + fmt(r.vx, 4) + ' m/s, vy = ' + fmt(r.vy, 4) + ' m/s',
      'Time of flight   : ' + fmt(r.flightTime, 6) + ' s',
      'Max height       : ' + fmt(r.maxHeight, 6) + ' m',
      'Horizontal range : ' + fmt(r.range, 6) + ' m',
      'Impact speed     : ' + fmt(r.impactSpeed, 6) + ' m/s'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "20, 45",
      modes: ["Projectile Trajectory"],
      code: true,
      placeholder: "Enter \"speed_m_s, angle_deg\" (optional: initialHeight_m, g)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
