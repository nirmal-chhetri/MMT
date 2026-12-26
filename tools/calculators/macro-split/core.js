(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["macro-split"] = factory();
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

  const PRESETS = {
    'Balanced (30P/40C/30F)': [30, 40, 30],
    'High Protein (40P/35C/25F)': [40, 35, 25],
    'Low Carb (35P/20C/45F)': [35, 20, 45],
    'Endurance (20P/55C/25F)': [20, 55, 25]
  };
  function calculate(input, mode = 'Balanced (30P/40C/30F)') {
    const t = checkStr(input, 'Enter "dailyCalories" or "dailyCalories, protein%, carbs%, fat%" (e.g., 2200).');
    const nums = parseNums(t, 1, 4, 'Enter 1 value ("calories") or 4 values ("calories, protein%, carbs%, fat%").');
    if (nums.length !== 1 && nums.length !== 4) throw new Error('Enter 1 value (use preset) or 4 values (custom P/C/F %).');
    const calories = nums[0];
    if (calories <= 0 || calories > 20000) throw new Error('Daily calories must be in (0, 20000].');
    const [pPct, cPct, fPct] = nums.length === 4 ? nums.slice(1) : (PRESETS[mode] || PRESETS['Balanced (30P/40C/30F)']);
    if (pPct < 0 || cPct < 0 || fPct < 0 || Math.abs(pPct + cPct + fPct - 100) > 0.01) {
      throw new Error('Protein %, Carbs %, and Fat % must be >= 0 and sum to 100%.');
    }
    const proteinKcal = cz(calories * pPct / 100), carbsKcal = cz(calories * cPct / 100), fatKcal = cz(calories * fPct / 100);
    return {
      mode, calories, ratios: { proteinPct: pPct, carbsPct: cPct, fatPct: fPct },
      proteinGrams: cz(proteinKcal / 4), carbsGrams: cz(carbsKcal / 4), fatGrams: cz(fatKcal / 9),
      proteinKcal, carbsKcal, fatKcal
    };
  }
  function format(input, mode = 'Balanced (30P/40C/30F)') {
    const r = calculate(input, mode);
    return [
      'Daily target     : ' + fmt(r.calories, 0) + ' kcal',
      'Protein (4 kc/g) : ' + fmt(r.proteinGrams, 1) + ' g  (' + fmt(r.proteinKcal, 0) + ' kcal, ' + fmt(r.ratios.proteinPct, 1) + '%)',
      'Carbs   (4 kc/g) : ' + fmt(r.carbsGrams, 1) + ' g  (' + fmt(r.carbsKcal, 0) + ' kcal, ' + fmt(r.ratios.carbsPct, 1) + '%)',
      'Fat     (9 kc/g) : ' + fmt(r.fatGrams, 1) + ' g  (' + fmt(r.fatKcal, 0) + ' kcal, ' + fmt(r.ratios.fatPct, 1) + '%)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2200",
      modes: ["Balanced (30P/40C/30F)","High Protein (40P/35C/25F)","Low Carb (35P/20C/45F)","Endurance (20P/55C/25F)"],
      code: true,
      placeholder: "Enter \"dailyCalories\" or \"dailyCalories, protein%, carbs%, fat%\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
