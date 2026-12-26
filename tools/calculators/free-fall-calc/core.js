(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["free-fall-calc"] = factory();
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

  function calculate(input, mode = 'From Height (m)') {
    const t = checkStr(input, 'Enter height in meters (e.g., 45) or time/velocity with optional g.');
    const [val, g = 9.80665] = parseNums(t, 1, 2, 'Enter 1 or 2 values: "measurement" (optional gravity g in m/s²).');
    if (val < 0 || g <= 0) throw new Error('Measurement must be >= 0 and gravity g > 0.');
    let height, time, velocity;
    if (mode === 'From Fall Time (s)') {
      time = val; velocity = cz(g * time); height = cz(0.5 * g * time * time);
    } else if (mode === 'From Impact Velocity (m/s)') {
      velocity = val; time = cz(velocity / g); height = cz((velocity * velocity) / (2 * g));
    } else {
      height = val; time = cz(Math.sqrt((2 * height) / g)); velocity = cz(g * time);
    }
    return { mode, height, time, velocity, velocityKmh: cz(velocity * 3.6), g };
  }
  function format(input, mode = 'From Height (m)') {
    const r = calculate(input, mode);
    return [
      'Drop height (h)  : ' + fmt(r.height, 6) + ' m',
      'Fall time (t)    : ' + fmt(r.time, 6) + ' s',
      'Impact speed (v) : ' + fmt(r.velocity, 6) + ' m/s (' + fmt(r.velocityKmh, 4) + ' km/h)',
      'Gravity (g)      : ' + fmt(r.g, 5) + ' m/s²'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "45",
      modes: ["From Height (m)","From Fall Time (s)","From Impact Velocity (m/s)"],
      code: true,
      placeholder: "Enter height (m), time (s), or velocity (m/s), optional 2nd: g…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
