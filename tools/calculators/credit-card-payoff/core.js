(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["credit-card-payoff"] = factory();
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

  function calculate(input, mode = 'Months to Payoff (balance, apr%, monthly)') {
    const t = checkStr(input, 'Enter "balance, apr%, monthlyPayment" (e.g., 5000, 19.99%, 200).');
    const [balance, apr, third] = parseNums(t, 3, 3, 'Enter 3 values: "balance, apr%, monthly" or "balance, apr%, months".');
    if (balance <= 0 || third <= 0) throw new Error('Balance and payment/months must be greater than 0.');
    if (apr < 0 || apr > 100) throw new Error('APR must be between 0% and 100%.');
    const r = apr / 100 / 12;
    if (mode === 'Monthly Needed (balance, apr%, months)') {
      if (third > 600) throw new Error('Target months must be <= 600.');
      const monthly = r === 0 ? balance / third : balance * r / (1 - Math.pow(1 + r, -third));
      const totalPaid = cz(monthly * third);
      return { mode, balance, apr, months: third, monthlyPayment: cz(monthly), totalPaid, totalInterest: cz(totalPaid - balance) };
    }
    const firstInterest = balance * r;
    if (r > 0 && third <= firstInterest) {
      throw new Error('Monthly payment must exceed first-month interest (' + fm(firstInterest) + ').');
    }
    const exactMonths = r === 0 ? balance / third : -Math.log(1 - balance * r / third) / Math.log(1 + r);
    const months = Math.ceil(exactMonths);
    const totalPaid = cz(third * exactMonths);
    return {
      mode, balance, apr, monthlyPayment: third,
      exactMonths: cz(exactMonths), months, years: cz(exactMonths / 12),
      totalPaid, totalInterest: cz(totalPaid - balance)
    };
  }
  function format(input, mode = 'Months to Payoff (balance, apr%, monthly)') {
    const r = calculate(input, mode);
    if (mode === 'Monthly Needed (balance, apr%, months)') {
      return [
        'Starting balance : ' + fm(r.balance) + ' @ ' + fmt(r.apr, 2) + '% APR',
        'Payoff target    : ' + fmt(r.months, 2) + ' months',
        'Monthly needed   : ' + fm(r.monthlyPayment),
        'Total interest   : ' + fm(r.totalInterest),
        'Total paid       : ' + fm(r.totalPaid)
      ].join('\n');
    }
    return [
      'Starting balance : ' + fm(r.balance) + ' @ ' + fmt(r.apr, 2) + '% APR',
      'Monthly payment  : ' + fm(r.monthlyPayment),
      'Time to payoff   : ' + r.months + ' months (' + fmt(r.years, 2) + ' years)',
      'Total interest   : ' + fm(r.totalInterest),
      'Total paid       : ' + fm(r.totalPaid)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "5000, 19.99%, 200",
      modes: ["Months to Payoff (balance, apr%, monthly)","Monthly Needed (balance, apr%, months)"],
      code: true,
      placeholder: "Enter \"balance, apr%, monthlyPayment\" (or months in second mode)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
