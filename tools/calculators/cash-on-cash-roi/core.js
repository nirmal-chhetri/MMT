(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cash-on-cash-roi"] = factory();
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

  function calculate(input, mode = 'Annual Cash Flow & Cash Invested') {
    const t = checkStr(input, 'Enter "cashFlow, totalCashInvested" (e.g., 8400, 70000).');
    const [cf, cash] = parseNums(t, 2, 2, 'Enter 2 values: "cashFlow, totalCashInvested".');
    if (cash <= 0) throw new Error('Total cash invested must be greater than 0.');
    const annualCf = mode.startsWith('Monthly') ? cz(cf * 12) : cz(cf);
    const monthlyCf = cz(annualCf / 12);
    const cocPct = cz((annualCf / cash) * 100);
    const paybackYears = annualCf > 0 ? cz(cash / annualCf) : null;
    return { mode, annualCashFlow: annualCf, monthlyCashFlow: monthlyCf, cashInvested: cash, cocPct, paybackYears };
  }
  function format(input, mode = 'Annual Cash Flow & Cash Invested') {
    const r = calculate(input, mode);
    return [
      'Annual cash flow : ' + fm(r.annualCashFlow) + ' (' + fm(r.monthlyCashFlow) + '/mo)',
      'Cash invested    : ' + fm(r.cashInvested),
      'Cash-on-cash ROI : ' + fmt(r.cocPct, 4) + '%',
      'Payback period   : ' + (r.paybackYears === null ? 'N/A (non-positive cash flow)' : fmt(r.paybackYears, 2) + ' years')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "8400, 70000",
      modes: ["Annual Cash Flow & Cash Invested","Monthly Cash Flow & Cash Invested"],
      code: true,
      placeholder: "Enter \"annualCashFlow, totalCashInvested\" (e.g., 8400, 70000)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
