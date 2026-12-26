(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pace-to-speed"] = factory();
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

  function parsePaceMin(raw) {
    const m = /^(\d+):([0-5]?\d(?:\.\d+)?)$/.exec(raw.trim());
    if (m) return Number(m[1]) + Number(m[2]) / 60;
    return parseNumToken(raw);
  }
  function fmtMmSs(mins) {
    const s = Math.round(mins * 60);
    return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
  function calculate(input, mode = 'min/km → Speed') {
    const t = checkStr(input, 'Enter pace as "mm:ss" or minutes (e.g., 5:00).');
    const paceMin = parsePaceMin(t);
    if (!Number.isFinite(paceMin) || paceMin <= 0) throw new Error('Pace must be greater than 0.');
    const minPerKm = mode.includes('mile') ? cz(paceMin / 1.609344) : cz(paceMin);
    const minPerMile = cz(minPerKm * 1.609344);
    const kmh = cz(60 / minPerKm), mph = cz(60 / minPerMile), ms = cz(kmh / 3.6);
    return { mode, minPerKm, minPerMile, kmh, mph, ms, paceKmStr: fmtMmSs(minPerKm), paceMiStr: fmtMmSs(minPerMile) };
  }
  function format(input, mode = 'min/km → Speed') {
    const r = calculate(input, mode);
    return [
      'Pace (/km)       : ' + r.paceKmStr + ' /km',
      'Pace (/mile)     : ' + r.paceMiStr + ' /mi',
      'Speed (km/h)     : ' + fmt(r.kmh, 3) + ' km/h',
      'Speed (mph)      : ' + fmt(r.mph, 3) + ' mph (' + fmt(r.ms, 3) + ' m/s)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "5:00",
      modes: ["min/km → Speed","min/mile → Speed"],
      code: true,
      placeholder: "Enter pace as \"mm:ss\" or decimal minutes (e.g., 5:00 or 8:15)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
