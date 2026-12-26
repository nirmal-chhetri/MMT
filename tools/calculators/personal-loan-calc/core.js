(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["personal-loan-calc"] = factory();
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
    const t = checkStr(input, 'Enter "loanAmount, apr%, months" (optional 4th: originationFee%), e.g., 15000, 9.5%, 36, 3%.');
    const [P, apr, months, feePct = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "loanAmount, apr%, months, originationFee%".');
    if (P <= 0 || apr < 0 || apr > 100 || months <= 0 || months > 360 || feePct < 0 || feePct >= 50) throw new Error('Loan/months must be > 0, APR 0–100%, fee 0–50%.');
    const r = apr / 100 / 12;
    const monthly = r === 0 ? P / months : (P * r * Math.pow(1 + r, months)) / (Math.pow(1 + r, months) - 1);
    const fee = cz(P * feePct / 100), netCash = cz(P - fee);
    const totalPaid = cz(monthly * months), totalInterest = cz(totalPaid - P), totalCost = cz(totalInterest + fee);
    return { loanAmount: P, apr, months, originationFee: fee, netDisbursed: netCash, monthlyPayment: cz(monthly), totalInterest, totalCost };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Monthly payment  : ' + fm(r.monthlyPayment) + ' × ' + r.months + ' mo',
      'Origination fee  : ' + fm(r.originationFee) + ' (net cash: ' + fm(r.netDisbursed) + ')',
      'Total interest   : ' + fm(r.totalInterest),
      'Total cost (int+f): ' + fm(r.totalCost)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "15000, 9.5%, 36, 3%",
      modes: ["Personal Loan"],
      code: true,
      placeholder: "Enter \"loanAmount, apr%, months\" (optional 4th: originationFee%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
