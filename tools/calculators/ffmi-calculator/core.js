(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ffmi-calculator"] = factory();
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
    const t = checkStr(input, 'Enter "weight_kg, height_cm, bodyFat%" (e.g., 80, 180, 14%).');
    const [w, hCm, bfPct] = parseNums(t, 3, 3, 'Enter 3 values: "weight_kg, height_cm, bodyFat%".');
    if (w <= 0 || hCm <= 0 || bfPct < 0 || bfPct >= 80) throw new Error('Weight/height must be > 0 and body fat in [0%, 80%).');
    const hM = hCm / 100;
    const leanKg = cz(w * (1 - bfPct / 100));
    const ffmi = cz(leanKg / (hM * hM));
    const normalizedFfmi = cz(ffmi + 6.1 * (1.8 - hM));
    return { weightKg: w, heightCm: hCm, bodyFatPct: bfPct, leanMassKg: leanKg, ffmi, normalizedFfmi };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Lean mass        : ' + fmt(r.leanMassKg, 2) + ' kg',
      'FFMI             : ' + fmt(r.ffmi, 2),
      'Normalized FFMI  : ' + fmt(r.normalizedFfmi, 2) + ' (1.80 m ref.)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "80, 180, 14%",
      modes: ["Metric (weight kg, height cm, bodyFat%)"],
      code: true,
      placeholder: "Enter \"weight_kg, height_cm, bodyFat%\" (e.g., 80, 180, 14%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
