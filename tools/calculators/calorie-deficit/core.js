(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["calorie-deficit"] = factory();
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

  function calculate(input, mode = 'Metric (TDEE, deficit kcal, goalLoss kg)') {
    const t = checkStr(input, 'Enter "tdeeKcal, dailyDeficit, targetLoss" (e.g., 2400, 500, 6).');
    const [tdee, deficit, loss] = parseNums(t, 3, 3, 'Enter 3 positive values: "tdee, dailyDeficit, targetLoss".');
    if (tdee <= 0 || deficit <= 0 || loss <= 0 || deficit >= tdee) throw new Error('TDEE/deficit/loss must be > 0 and deficit < TDEE.');
    const kcalPerUnit = mode.startsWith('Imperial') ? 3500 : 7700;
    const unit = mode.startsWith('Imperial') ? 'lb' : 'kg';
    const dailyTarget = cz(tdee - deficit);
    const totalKcal = cz(loss * kcalPerUnit);
    const days = cz(totalKcal / deficit);
    const weeklyLoss = cz((deficit * 7) / kcalPerUnit);
    return { mode, unit, tdee, deficit, dailyTarget, targetLoss: loss, days, weeks: cz(days / 7), weeklyLoss };
  }
  function format(input, mode = 'Metric (TDEE, deficit kcal, goalLoss kg)') {
    const r = calculate(input, mode);
    return [
      'Daily intake     : ' + fmt(r.dailyTarget, 0) + ' kcal/day (−' + fmt(r.deficit, 0) + ' deficit)',
      'Est. weekly pace : ' + fmt(r.weeklyLoss, 2) + ' ' + r.unit + '/week',
      'Projected time   : ' + fmt(r.weeks, 1) + ' weeks (' + fmt(r.days, 0) + ' days)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2400, 500, 6",
      modes: ["Metric (TDEE, deficit kcal, goalLoss kg)","Imperial (TDEE, deficit kcal, goalLoss lb)"],
      code: true,
      placeholder: "Enter \"tdeeKcal, dailyDeficitKcal, targetLoss\" (e.g., 2400, 500, 6)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
