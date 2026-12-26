(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["caffeine-half-life"] = factory();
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
    const t = checkStr(input, 'Enter "dose_mg, hoursElapsed" (optional 3rd: halfLifeHours), e.g., 200, 8, 5.');
    const [dose, hours, hl = 5] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "dose_mg, hoursElapsed" (optional halfLifeHours).');
    if (dose < 0 || hours < 0 || hl <= 0) throw new Error('Dose/hours must be >= 0 and half-life > 0.');
    const remainingMg = cz(dose * Math.pow(0.5, hours / hl));
    const clearedPct = dose > 0 ? cz(((dose - remainingMg) / dose) * 100) : 100;
    const hoursToBelow50 = dose > 50 ? cz(hl * Math.log2(dose / 50)) : 0;
    return { doseMg: dose, hoursElapsed: hours, halfLifeHours: hl, remainingMg, clearedPct, hoursToBelow50 };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Remaining level  : ' + fmt(r.remainingMg, 2) + ' mg (' + fmt(100 - r.clearedPct, 1) + '% of dose)',
      'Cleared          : ' + fmt(r.clearedPct, 1) + '%',
      'Time to <= 50 mg : ' + fmt(r.hoursToBelow50, 2) + ' hours from intake'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "200, 8, 5",
      modes: ["Remaining Caffeine"],
      code: true,
      placeholder: "Enter \"dose_mg, hoursElapsed\" (optional 3rd: halfLifeHours, default 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
