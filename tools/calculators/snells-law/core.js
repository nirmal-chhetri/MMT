(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["snells-law"] = factory();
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
    const t = checkStr(input, 'Enter "n1, n2, incidentAngleDeg" (e.g., 1.0, 1.5, 30).');
    const [n1, n2, theta1] = parseNums(t, 3, 3, 'Enter 3 values: "n1, n2, incidentAngleDeg".');
    if (n1 < 1 || n2 < 1) throw new Error('Refractive indices n1 and n2 must be >= 1.');
    if (theta1 < 0 || theta1 >= 90) throw new Error('Incident angle must be in [0°, 90°).');
    const sin2 = (n1 / n2) * Math.sin((theta1 * Math.PI) / 180);
    const tir = sin2 > 1;
    const theta2 = tir ? null : cz((Math.asin(Math.min(1, sin2)) * 180) / Math.PI);
    const criticalAngle = n1 > n2 ? cz((Math.asin(n2 / n1) * 180) / Math.PI) : null;
    const brewsterAngle = cz((Math.atan(n2 / n1) * 180) / Math.PI);
    return { n1, n2, theta1, sin2: cz(sin2), totalInternalReflection: tir, theta2, criticalAngle, brewsterAngle };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Media indices    : n1 = ' + fmt(r.n1, 4) + ' → n2 = ' + fmt(r.n2, 4),
      'Incident angle   : ' + fmt(r.theta1, 4) + '°',
      'Refracted angle  : ' + (r.totalInternalReflection ? 'Total Internal Reflection (sin θ2 = ' + fmt(r.sin2, 4) + ' > 1)' : fmt(r.theta2, 6) + '°'),
      'Critical angle   : ' + (r.criticalAngle === null ? 'None (n1 <= n2)' : fmt(r.criticalAngle, 4) + '°'),
      'Brewster angle   : ' + fmt(r.brewsterAngle, 4) + '°'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1.0, 1.5, 30",
      modes: ["Refraction Angle"],
      code: true,
      placeholder: "Enter \"n1, n2, incidentAngleDeg\" (e.g., 1.0, 1.5, 30)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
