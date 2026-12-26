(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lean-body-mass"] = factory();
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

  function calculate(input, mode = 'Male (weight kg, height cm)') {
    const t = checkStr(input, 'Enter "weight_kg, height_cm" (e.g., 75, 178).');
    const [w, h] = parseNums(t, 2, 2, 'Enter 2 positive values: "weight_kg, height_cm".');
    if (w <= 0 || h <= 0) throw new Error('Weight and height must be greater than 0.');
    const female = mode.startsWith('Female');
    const boer = cz(female ? 0.252 * w + 0.473 * h - 48.3 : 0.407 * w + 0.267 * h - 19.2);
    const hume = cz(female ? 0.29569 * w + 0.41813 * h - 43.2933 : 0.32810 * w + 0.33929 * h - 29.5336);
    const james = cz(female ? 1.07 * w - 148 * Math.pow(w / h, 2) : 1.1 * w - 128 * Math.pow(w / h, 2));
    const avg = cz((boer + hume + james) / 3);
    const bodyFatPct = cz(Math.max(0, ((w - boer) / w) * 100));
    return { mode, weightKg: w, heightCm: h, boerKg: boer, humeKg: hume, jamesKg: james, avgKg: avg, estBodyFatPct: bodyFatPct };
  }
  function format(input, mode = 'Male (weight kg, height cm)') {
    const r = calculate(input, mode);
    return [
      'Boer LBM         : ' + fmt(r.boerKg, 2) + ' kg (est. fat ' + fmt(r.estBodyFatPct, 1) + '%)',
      'Hume LBM         : ' + fmt(r.humeKg, 2) + ' kg',
      'James LBM        : ' + fmt(r.jamesKg, 2) + ' kg',
      'Average LBM      : ' + fmt(r.avgKg, 2) + ' kg'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "75, 178",
      modes: ["Male (weight kg, height cm)","Female (weight kg, height cm)"],
      code: true,
      placeholder: "Enter \"weight_kg, height_cm\" (e.g., 75, 178)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
