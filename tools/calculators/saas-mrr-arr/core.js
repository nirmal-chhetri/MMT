(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["saas-mrr-arr"] = factory();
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
    const t = checkStr(input, 'Enter "customers, avgMonthlyPrice" (optional: newCust, churnedCust).');
    const [cust, arpu, added = 0, churned = 0] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "customers, arpu, newCust, churnedCust".');
    if (cust < 0 || arpu < 0 || added < 0 || churned < 0) throw new Error('Inputs cannot be negative.');
    const mrr = cz(cust * arpu), arr = cz(mrr * 12);
    const netNewCust = cz(added - churned), netNewMrr = cz(netNewCust * arpu);
    const nextMrr = cz(Math.max(0, mrr + netNewMrr));
    return { customers: cust, arpu, mrr, arr, netNewMrr, nextMonthMrr: nextMrr, nextMonthArr: cz(nextMrr * 12) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Current MRR      : ' + fm(r.mrr) + ' (' + fmt(r.customers, 0) + ' × ' + fm(r.arpu) + ')',
      'Current ARR      : ' + fm(r.arr),
      'Net new MRR      : ' + (r.netNewMrr >= 0 ? '+' : '') + fm(r.netNewMrr),
      'Next month MRR   : ' + fm(r.nextMonthMrr) + ' (ARR ' + fm(r.nextMonthArr) + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "250, 49, 15, 5",
      modes: ["MRR & ARR Snapshot"],
      code: true,
      placeholder: "Enter \"customers, avgMonthlyPrice\" (optional: newCust, churnedCust)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
