(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["protein-intake"] = factory();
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

  const GOALS = {
    'Strength / Hypertrophy (1.6–2.2 g/kg)': [1.6, 2.2],
    'Endurance (1.2–1.6 g/kg)': [1.2, 1.6],
    'General Health (0.8–1.2 g/kg)': [0.8, 1.2],
    'Weight in lbs (Strength)': [1.6, 2.2]
  };
  function calculate(input, mode = 'Strength / Hypertrophy (1.6–2.2 g/kg)') {
    const t = checkStr(input, 'Enter body weight (optional 2nd: meals/day), e.g., 75 or 75, 4.');
    const [w, meals = 4] = parseNums(t, 1, 2, 'Enter 1 or 2 values: "weight" (optional mealsPerDay).');
    if (w <= 0 || !Number.isInteger(meals) || meals < 1 || meals > 10) throw new Error('Weight must be > 0 and meals an integer 1–10.');
    const kg = mode.includes('lbs') ? w * 0.45359237 : w;
    const [lo, hi] = GOALS[mode] || [1.6, 2.2];
    const minG = cz(kg * lo), maxG = cz(kg * hi), midG = cz((minG + maxG) / 2);
    return { mode, weightKg: cz(kg), minGrams: minG, maxGrams: maxG, targetGrams: midG, perMealGrams: cz(midG / meals), meals };
  }
  function format(input, mode = 'Strength / Hypertrophy (1.6–2.2 g/kg)') {
    const r = calculate(input, mode);
    return [
      'Weight           : ' + fmt(r.weightKg, 1) + ' kg',
      'Daily range      : ' + fmt(r.minGrams, 0) + ' – ' + fmt(r.maxGrams, 0) + ' g/day',
      'Midpoint target  : ' + fmt(r.targetGrams, 1) + ' g/day (' + fmt(r.perMealGrams, 1) + ' g × ' + r.meals + ' meals)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "75",
      modes: ["Strength / Hypertrophy (1.6–2.2 g/kg)","Endurance (1.2–1.6 g/kg)","General Health (0.8–1.2 g/kg)","Weight in lbs (Strength)"],
      code: true,
      placeholder: "Enter body weight (kg, or lbs in lbs mode), optional 2nd: meals/day (default 4)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
