(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["net-profit-margin"] = factory();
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

  function calculate(input, mode = 'From Net Income (revenue, netIncome)') {
    const t = checkStr(input, 'Enter "revenue, netIncome" (e.g., 250000, 42500).');
    const [revenue, second] = parseNums(t, 2, 2, 'Enter 2 values: "revenue, netIncome" (or "revenue, totalExpenses").');
    if (revenue <= 0) throw new Error('Revenue must be greater than 0.');
    const netIncome = mode === 'From Expenses (revenue, totalExpenses)' ? cz(revenue - second) : cz(second);
    const totalExpenses = cz(revenue - netIncome);
    const marginPct = cz((netIncome / revenue) * 100);
    const expenseRatioPct = cz((totalExpenses / revenue) * 100);
    return { mode, revenue, netIncome, totalExpenses, marginPct, expenseRatioPct };
  }
  function format(input, mode = 'From Net Income (revenue, netIncome)') {
    const r = calculate(input, mode);
    return [
      'Revenue          : ' + fm(r.revenue),
      'Total expenses   : ' + fm(r.totalExpenses) + ' (' + fmt(r.expenseRatioPct, 2) + '%)',
      'Net income       : ' + fm(r.netIncome),
      'Net profit margin: ' + fmt(r.marginPct, 4) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "250000, 42500",
      modes: ["From Net Income (revenue, netIncome)","From Expenses (revenue, totalExpenses)"],
      code: true,
      placeholder: "Enter \"revenue, netIncome\" (or \"revenue, totalExpenses\")…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
