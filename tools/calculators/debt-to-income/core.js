(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["debt-to-income"] = factory();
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
    const t = checkStr(input, 'Enter "monthlyDebt, grossMonthlyIncome" (e.g., 1850, 6500).');
    const nums = parseNums(t, 2, 3, 'Enter 2 or 3 values: "monthlyDebt, grossMonthlyIncome" (optional housingPayment).');
    const [debt, income, housing] = nums;
    if (debt < 0 || income <= 0 || (housing !== undefined && housing < 0)) {
      throw new Error('Income must be > 0 and debt/housing payments >= 0.');
    }
    const dtiPct = cz((debt / income) * 100);
    const frontEndPct = housing !== undefined ? cz((housing / income) * 100) : null;
    const remaining = cz(income - debt);
    const tier = dtiPct <= 28 ? 'Strong (<= 28%)' : dtiPct <= 36 ? 'Healthy (28–36%)' : dtiPct <= 43 ? 'Elevated (36–43% QM limit)' : 'High risk (> 43%)';
    return { monthlyDebt: debt, grossMonthlyIncome: income, dtiPct, frontEndPct, remainingIncome: remaining, tier };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Monthly debt     : ' + fm(r.monthlyDebt),
      'Gross income/mo  : ' + fm(r.grossMonthlyIncome),
      'Back-end DTI     : ' + fmt(r.dtiPct, 2) + '%'
    ];
    if (r.frontEndPct !== null) lines.push('Front-end DTI    : ' + fmt(r.frontEndPct, 2) + '%');
    lines.push('Remaining gross  : ' + fm(r.remainingIncome), 'Lending tier     : ' + r.tier);
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1850, 6500",
      modes: ["DTI Ratio"],
      code: true,
      placeholder: "Enter \"monthlyDebt, grossMonthlyIncome\" (optional 3rd: housingPayment)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
