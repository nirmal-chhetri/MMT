(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bac-estimator"] = factory();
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

  function calculate(input, mode = 'Male (r=0.68, weight lb)') {
    const t = checkStr(input, 'Enter "standardDrinks, weight, hours" (e.g., 3, 170, 2).');
    const [drinks, weight, hours] = parseNums(t, 3, 3, 'Enter 3 values: "standardDrinks, bodyWeight, hoursElapsed".');
    if (drinks < 0 || weight <= 0 || hours < 0) throw new Error('Weight must be > 0 and drinks/hours >= 0.');
    const rFactor = mode.includes('Female') ? 0.55 : 0.68;
    const weightGrams = mode.startsWith('Metric') ? weight * 1000 : weight * 453.59237;
    const alcoholGrams = drinks * 14;
    const rawBac = ((alcoholGrams / (weightGrams * rFactor)) * 100) - 0.015 * hours;
    const bacPct = cz(Math.max(0, rawBac));
    const hoursToZero = cz(bacPct / 0.015);
    return { mode, drinks, bacPct, hoursToZero };
  }
  function format(input, mode = 'Male (r=0.68, weight lb)') {
    const r = calculate(input, mode);
    return [
      'Estimated BAC    : ' + fmt(r.bacPct, 4) + '%',
      'Est. hrs to 0.00 : ' + fmt(r.hoursToZero, 2) + ' hrs (at 0.015%/hr)',
      'Note             : Widmark estimate only — never use to judge fitness to drive.'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3, 170, 2",
      modes: ["Male (r=0.68, weight lb)","Female (r=0.55, weight lb)","Metric Male (r=0.68, kg)","Metric Female (r=0.55, kg)"],
      code: true,
      placeholder: "Enter \"standardDrinks, bodyWeight, hoursSinceStart\" (e.g., 3, 170, 2)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
