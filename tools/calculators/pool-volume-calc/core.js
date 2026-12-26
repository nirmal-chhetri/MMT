(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pool-volume-calc"] = factory();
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

  function calculate(input, mode = 'Rectangular (L ft, W ft, shallow ft, deep ft)') {
    const t = checkStr(input, 'Enter pool dimensions in feet (e.g., 30, 15, 3.5, 8).');
    let cuFt;
    if (mode.startsWith('Round')) {
      const [dia, depth] = parseNums(t, 2, 2, 'Enter 2 positive values: "diameter_ft, avgDepth_ft".');
      if (dia <= 0 || depth <= 0) throw new Error('Diameter and depth must be > 0.');
      cuFt = cz(Math.PI * Math.pow(dia / 2, 2) * depth);
    } else {
      const nums = parseNums(t, 3, 4, 'Enter 3 values ("L, W, avgDepth") or 4 values ("L, W, shallow, deep").');
      const [l, w, d1, d2 = d1] = nums;
      if (l <= 0 || w <= 0 || d1 <= 0 || d2 <= 0) throw new Error('All pool dimensions must be > 0.');
      cuFt = cz(l * w * ((d1 + d2) / 2));
    }
    const usGallons = cz(cuFt * 7.4805194805);
    const cuMeters = cz(cuFt * 0.028316846592);
    return { mode, cuFt, usGallons, liters: cz(cuMeters * 1000), cuMeters };
  }
  function format(input, mode = 'Rectangular (L ft, W ft, shallow ft, deep ft)') {
    const r = calculate(input, mode);
    return [
      'Volume (US gal)  : ' + fmt(r.usGallons, 1) + ' gal',
      'Volume (liters)  : ' + fmt(r.liters, 1) + ' L (' + fmt(r.cuMeters, 2) + ' m³)',
      'Volume (cu ft)   : ' + fmt(r.cuFt, 2) + ' ft³'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "30, 15, 3.5, 8",
      modes: ["Rectangular (L ft, W ft, shallow ft, deep ft)","Round (diameter ft, avgDepth ft)"],
      code: true,
      placeholder: "Enter \"length_ft, width_ft, shallow_ft, deep_ft\" (e.g., 30, 15, 3.5, 8)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
