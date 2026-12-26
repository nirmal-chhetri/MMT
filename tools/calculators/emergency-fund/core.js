(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["emergency-fund"] = factory();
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
    const t = checkStr(input, 'Enter "monthlyExpenses, targetMonths" (e.g., 3500, 6, 8000, 500).');
    const [expenses, targetMonths, current = 0, monthlySaving = 0] = parseNums(
      t, 2, 4, 'Enter 2 to 4 values: "monthlyExpenses, targetMonths, currentSavings, monthlySaving".'
    );
    if (expenses <= 0 || targetMonths <= 0 || current < 0 || monthlySaving < 0) {
      throw new Error('Expenses and target months must be > 0; savings must be >= 0.');
    }
    const targetFund = cz(expenses * targetMonths);
    const shortfall = cz(Math.max(0, targetFund - current));
    const monthsCovered = cz(current / expenses);
    const monthsToGoal = shortfall === 0 ? 0 : (monthlySaving > 0 ? Math.ceil(shortfall / monthlySaving) : null);
    return { expenses, targetMonths, currentSavings: current, monthlySaving, targetFund, shortfall, monthsCovered, monthsToGoal };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Target reserve   : ' + fm(r.targetFund) + ' (' + fmt(r.targetMonths, 1) + ' months)',
      'Current savings  : ' + fm(r.currentSavings) + ' (' + fmt(r.monthsCovered, 2) + ' months covered)',
      'Remaining gap    : ' + fm(r.shortfall),
      'Months to goal   : ' + (r.monthsToGoal === null ? 'Enter monthly saving' : r.monthsToGoal + ' months')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3500, 6, 8000, 500",
      modes: ["Emergency Fund Plan"],
      code: true,
      placeholder: "Enter \"monthlyExpenses, targetMonths\" (optional: currentSavings, monthlySaving)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
