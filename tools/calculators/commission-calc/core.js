(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["commission-calc"] = factory();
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

  function calculate(input, mode = 'Commission + Base') {
    const t = checkStr(input, 'Enter "salesAmount, commissionRate%" (optional 3rd: basePay), e.g., 50000, 7.5%, 2000.');
    const [sales, rate, rawBase = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "salesAmount, commissionRate%" (optional basePay).');
    if (sales < 0 || rate < 0 || rate > 100 || rawBase < 0) {
      throw new Error('Sales and base pay must be >= 0 and commission rate between 0% and 100%.');
    }
    const base = mode === 'Commission Only' ? 0 : rawBase;
    const commission = cz(sales * (rate / 100));
    const totalEarnings = cz(base + commission);
    const effectiveRatePct = sales > 0 ? cz((totalEarnings / sales) * 100) : 0;
    return { mode, sales, rate, base, commission, totalEarnings, effectiveRatePct };
  }
  function format(input, mode = 'Commission + Base') {
    const r = calculate(input, mode);
    return [
      'Sales volume     : ' + fm(r.sales),
      'Commission rate  : ' + fmt(r.rate, 3) + '%',
      'Commission pay   : ' + fm(r.commission),
      'Base pay         : ' + fm(r.base),
      'Total earnings   : ' + fm(r.totalEarnings),
      'Effective rate   : ' + fmt(r.effectiveRatePct, 2) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "50000, 7.5%, 2000",
      modes: ["Commission + Base","Commission Only"],
      code: true,
      placeholder: "Enter \"salesAmount, commissionRate%\" (optional 3rd: basePay)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
