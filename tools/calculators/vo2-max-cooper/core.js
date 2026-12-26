(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["vo2-max-cooper"] = factory();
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

  function calculate(input, mode = 'Distance in Meters') {
    const t = checkStr(input, 'Enter 12-minute run distance (e.g., 2400 m).');
    const [val] = parseNums(t, 1, 1, 'Enter a single positive distance value.');
    if (val <= 0) throw new Error('Distance must be greater than 0.');
    const meters = mode === 'Distance in Miles' ? cz(val * 1609.344) : mode === 'Distance in Kilometers' ? cz(val * 1000) : val;
    if (meters < 600 || meters > 6000) throw new Error('12-minute distance must be between 600 m and 6,000 m.');
    const vo2Max = cz((meters - 504.9) / 44.73);
    const tier = vo2Max >= 55 ? 'Superior' : vo2Max >= 45 ? 'Excellent' : vo2Max >= 38 ? 'Good' : vo2Max >= 32 ? 'Fair' : 'Below average';
    return { mode, distanceMeters: meters, distanceKm: cz(meters / 1000), distanceMiles: cz(meters / 1609.344), vo2Max, tier };
  }
  function format(input, mode = 'Distance in Meters') {
    const r = calculate(input, mode);
    return [
      '12-min distance  : ' + fmt(r.distanceMeters, 1) + ' m (' + fmt(r.distanceMiles, 3) + ' mi)',
      'Estimated VO2 max: ' + fmt(r.vo2Max, 2) + ' mL/kg/min',
      'General tier     : ' + r.tier
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2400",
      modes: ["Distance in Meters","Distance in Miles","Distance in Kilometers"],
      code: true,
      placeholder: "Enter 12-minute run distance (e.g., 2400 m, 1.5 mi, or 2.4 km)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
