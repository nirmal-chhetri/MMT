(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hourly-to-salary"] = factory();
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

  function calculate(input, mode = 'Hourly → Salary') {
    const t = checkStr(input, 'Enter "hourlyRate" or "hourlyRate, hoursPerWeek, weeksPerYear" (e.g., 35, 40, 52).');
    const [val, hrs = 40, wks = 52] = parseNums(t, 1, 3, 'Enter 1 to 3 values: "rate, hoursPerWeek, weeksPerYear".');
    if (val < 0 || hrs <= 0 || hrs > 168 || wks <= 0 || wks > 52) {
      throw new Error('Rate must be >= 0, hours/week in (0, 168], and weeks/year in (0, 52].');
    }
    const annualHours = cz(hrs * wks);
    const annual = mode === 'Salary → Hourly' ? cz(val) : cz(val * annualHours);
    const hourly = mode === 'Salary → Hourly' ? cz(val / annualHours) : cz(val);
    return {
      mode, hourly, hoursPerWeek: hrs, weeksPerYear: wks, annualHours,
      daily: cz((hourly * hrs) / 5), weekly: cz(hourly * hrs),
      biweekly: cz(annual / 26), monthly: cz(annual / 12), annual
    };
  }
  function format(input, mode = 'Hourly → Salary') {
    const r = calculate(input, mode);
    return [
      'Hourly rate      : ' + fm(r.hourly) + ' (' + fmt(r.hoursPerWeek, 2) + ' h/wk × ' + fmt(r.weeksPerYear, 2) + ' wk)',
      'Daily (5-day)    : ' + fm(r.daily),
      'Weekly           : ' + fm(r.weekly),
      'Biweekly (26/yr) : ' + fm(r.biweekly),
      'Monthly (12/yr)  : ' + fm(r.monthly),
      'Annual salary    : ' + fm(r.annual)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "35, 40, 52",
      modes: ["Hourly → Salary","Salary → Hourly"],
      code: true,
      placeholder: "Enter \"hourlyRate\" or \"hourlyRate, hoursPerWeek, weeksPerYear\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
