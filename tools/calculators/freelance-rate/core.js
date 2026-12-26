(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["freelance-rate"] = factory();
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
    const t = checkStr(input, 'Enter "targetAnnualNet, expenses, billableHours, taxRate%" (e.g., 90000, 12000, 1200, 28%).');
    const [targetNet, expenses = 5000, billableHours = 1000, taxPct = 25] = parseNums(t, 1, 4, 'Enter 1 to 4 values: "targetNet, expenses, billableHours, taxRate%".');
    if (targetNet < 0 || expenses < 0) throw new Error('Target net income and expenses cannot be negative.');
    if (billableHours <= 0 || billableHours > 4000) throw new Error('Billable hours/year must be in (0, 4000].');
    if (taxPct < 0 || taxPct >= 100) throw new Error('Tax rate must be >= 0% and less than 100%.');
    const grossNeeded = cz((targetNet + expenses) / (1 - taxPct / 100));
    const taxReserve = cz(grossNeeded * (taxPct / 100));
    const hourlyRate = cz(grossNeeded / billableHours);
    return {
      targetNet, expenses, billableHours, taxPct, grossNeeded, taxReserve,
      hourlyRate, dayRate: cz(hourlyRate * 8), monthlyGross: cz(grossNeeded / 12)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Gross revenue    : ' + fm(r.grossNeeded) + '/yr',
      'Tax reserve      : ' + fm(r.taxReserve) + ' (' + fmt(r.taxPct, 2) + '%)',
      'Hourly rate      : ' + fm(r.hourlyRate) + '/hr (' + fmt(r.billableHours, 0) + ' billable hrs)',
      'Day rate (8h)    : ' + fm(r.dayRate) + '/day',
      'Monthly target   : ' + fm(r.monthlyGross) + '/mo'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "90000, 12000, 1200, 28%",
      modes: ["Target Rate"],
      code: true,
      placeholder: "Enter \"targetAnnualNet, expenses, billableHours, taxRate%\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
