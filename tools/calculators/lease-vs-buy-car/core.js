(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lease-vs-buy-car"] = factory();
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
    const t = checkStr(input, 'Enter "msrp, capCost, residual%, moneyFactor, months" (e.g., 40000, 38000, 58%, 0.0025, 36).');
    const [msrp, cap, resPct, mf, months] = parseNums(t, 5, 5, 'Enter 5 values: "msrp, capCost, residual%, moneyFactor, months".');
    if (msrp <= 0 || cap <= 0 || resPct <= 0 || resPct >= 100 || mf < 0 || months <= 0 || months > 84) throw new Error('Invalid lease parameters.');
    const residual = cz(msrp * resPct / 100);
    if (residual > cap) throw new Error('Residual value cannot exceed capitalized cost.');
    const depMonthly = cz((cap - residual) / months);
    const finMonthly = cz((cap + residual) * mf);
    const monthly = cz(depMonthly + finMonthly);
    return { msrp, capCost: cap, residual, equivAprPct: cz(mf * 2400), depMonthly, finMonthly, monthlyPayment: monthly, totalLeasePaid: cz(monthly * months) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Residual buyout  : ' + fm(r.residual) + ' (equiv. APR ' + fmt(r.equivAprPct, 2) + '%)',
      'Depreciation/mo  : ' + fm(r.depMonthly),
      'Finance fee/mo   : ' + fm(r.finMonthly),
      'Monthly lease    : ' + fm(r.monthlyPayment),
      'Total payments   : ' + fm(r.totalLeasePaid)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "40000, 38000, 58%, 0.0025, 36",
      modes: ["Lease Payment"],
      code: true,
      placeholder: "Enter \"msrp, capCost, residual%, moneyFactor, months\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
