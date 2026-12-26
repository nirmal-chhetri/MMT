(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["power-consumption-kwh"] = factory();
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
    const t = checkStr(input, 'Enter "watts, hoursPerDay, ratePerKwh" (e.g., 1500, 4, 0.16).');
    const [watts, hoursPerDay, rate, days = 30] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "watts, hoursPerDay, ratePerKwh" (optional days).');
    if (watts < 0 || hoursPerDay < 0 || hoursPerDay > 24 || rate < 0 || days <= 0 || days > 366) {
      throw new Error('Watts/rate must be >= 0, hours/day in [0, 24], and days in (0, 366].');
    }
    const dailyKwh = cz((watts * hoursPerDay) / 1000);
    const periodKwh = cz(dailyKwh * days);
    const yearlyKwh = cz(dailyKwh * 365);
    return {
      watts, hoursPerDay, rate, days, dailyKwh, periodKwh, yearlyKwh,
      dailyCost: cz(dailyKwh * rate), periodCost: cz(periodKwh * rate), yearlyCost: cz(yearlyKwh * rate)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Load             : ' + fmt(r.watts, 2) + ' W × ' + fmt(r.hoursPerDay, 2) + ' h/day @ ' + fmt(r.rate, 4) + '/kWh',
      'Daily usage      : ' + fmt(r.dailyKwh, 4) + ' kWh  (' + fm(r.dailyCost) + ')',
      'Period (' + fmt(r.days, 0) + ' d)   : ' + fmt(r.periodKwh, 4) + ' kWh  (' + fm(r.periodCost) + ')',
      'Yearly (365 d)   : ' + fmt(r.yearlyKwh, 4) + ' kWh  (' + fm(r.yearlyCost) + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1500, 4, 0.16",
      modes: ["Electricity Usage & Cost"],
      code: true,
      placeholder: "Enter \"watts, hoursPerDay, ratePerKwh\" (optional 4th: billingDays, default 30)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
