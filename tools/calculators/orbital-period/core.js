(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["orbital-period"] = factory();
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

  const G = 6.67430e-11, M_EARTH = 5.9722e24, R_EARTH = 6371000;
  function calculate(input, mode = 'Axis (m) & Central Mass (kg)') {
    const t = checkStr(input, 'Enter "semiMajorAxis_m, centralMass_kg" or Earth altitude in km.');
    let a, M;
    if (mode.startsWith('Earth Altitude')) {
      const [altKm] = parseNums(t, 1, 1, 'Enter 1 altitude value in km (e.g., 400 for ISS).');
      if (altKm <= 0) throw new Error('Altitude must be greater than 0 km.');
      a = R_EARTH + altKm * 1000; M = M_EARTH;
    } else {
      [a, M] = parseNums(t, 2, 2, 'Enter 2 positive values: "semiMajorAxis_m, centralMass_kg".');
      if (a <= 0 || M <= 0) throw new Error('Semi-major axis and central mass must be > 0.');
    }
    const periodS = cz(2 * Math.PI * Math.sqrt((a * a * a) / (G * M)));
    const speedMs = cz((2 * Math.PI * a) / periodS);
    return { mode, semiMajorAxisM: a, centralMassKg: M, periodS, periodMin: cz(periodS / 60), periodHours: cz(periodS / 3600), periodDays: cz(periodS / 86400), speedMs };
  }
  function format(input, mode = 'Axis (m) & Central Mass (kg)') {
    const r = calculate(input, mode);
    return [
      'Orbital period   : ' + fmt(r.periodMin, 3) + ' min (' + fmt(r.periodHours, 4) + ' hrs / ' + fmt(r.periodDays, 4) + ' d)',
      'In seconds       : ' + fmt(r.periodS, 2) + ' s',
      'Mean speed       : ' + fmt(r.speedMs, 2) + ' m/s (' + fmt(r.speedMs / 1000, 4) + ' km/s)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "6771000, 5.9722e24",
      modes: ["Axis (m) & Central Mass (kg)","Earth Altitude (km) Only"],
      code: true,
      placeholder: "Enter \"semiMajorAxis_m, centralMass_kg\" (or Earth altitude in km)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
