(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["churn-rate-calc"] = factory();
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
    const t = checkStr(input, 'Enter "startingCustomers, lostCustomers" (e.g., 500, 15).');
    const [start, lost] = parseNums(t, 2, 2, 'Enter 2 values: "startingCustomers, lostCustomers".');
    if (start <= 0 || lost < 0 || lost > start) throw new Error('Starting customers must be > 0 and 0 <= lost <= starting.');
    const monthlyChurnPct = cz((lost / start) * 100);
    const retentionPct = cz(100 - monthlyChurnPct);
    const annualChurnPct = cz((1 - Math.pow(1 - lost / start, 12)) * 100);
    const avgLifetimeMonths = lost > 0 ? cz(start / lost) : null;
    return { start, lost, monthlyChurnPct, retentionPct, annualChurnPct, avgLifetimeMonths };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Monthly churn    : ' + fmt(r.monthlyChurnPct, 4) + '%',
      'Monthly retention: ' + fmt(r.retentionPct, 4) + '%',
      'Annualized churn : ' + fmt(r.annualChurnPct, 4) + '%',
      'Avg lifetime     : ' + (r.avgLifetimeMonths === null ? '∞ (0% churn)' : fmt(r.avgLifetimeMonths, 2) + ' months')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "500, 15",
      modes: ["Monthly Churn"],
      code: true,
      placeholder: "Enter \"startingCustomers, lostCustomers\" (e.g., 500, 15)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
