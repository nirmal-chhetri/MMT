(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["escape-velocity"] = factory();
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

  const G = 6.67430e-11;
  function calculate(input) {
    const t = checkStr(input, 'Enter "mass_kg, radius_m" (e.g., 5.9722e24, 6371000).');
    const [mass, radius] = parseNums(t, 2, 2, 'Enter 2 positive values: "mass_kg, radius_m".');
    if (mass <= 0 || radius <= 0) throw new Error('Mass and radius must be greater than 0.');
    const vEsc = cz(Math.sqrt((2 * G * mass) / radius));
    const vOrb = cz(vEsc / Math.SQRT2);
    const surfaceG = cz((G * mass) / (radius * radius));
    return { mass, radius, escapeVelocityMs: vEsc, escapeVelocityKms: cz(vEsc / 1000), circularOrbitMs: vOrb, surfaceGravityMs2: surfaceG };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Escape velocity  : ' + fmt(r.escapeVelocityMs, 2) + ' m/s (' + fmt(r.escapeVelocityKms, 4) + ' km/s)',
      'Low orbit speed  : ' + fmt(r.circularOrbitMs, 2) + ' m/s',
      'Surface gravity  : ' + fmt(r.surfaceGravityMs2, 4) + ' m/s²'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "5.9722e24, 6371000",
      modes: ["From Mass (kg) & Radius (m)"],
      code: true,
      placeholder: "Enter \"mass_kg, radius_m\" (Earth: 5.9722e24, 6371000)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
