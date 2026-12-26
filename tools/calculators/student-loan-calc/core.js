(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["student-loan-calc"] = factory();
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
    const t = checkStr(input, 'Enter "balance, apr%, years" (optional 4th: extraMonthly), e.g., 35000, 5.5%, 10, 100.');
    const [P, apr, years, extra = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "balance, apr%, years" (optional extraMonthly).');
    if (P <= 0 || apr < 0 || apr > 50 || years <= 0 || years > 50 || extra < 0) throw new Error('Balance/years must be > 0, APR in [0%, 50%], extra >= 0.');
    const n = years * 12, r = apr / 100 / 12;
    const basePmt = r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
    const stdInterest = cz(basePmt * n - P);
    let bal = P, months = 0, totalInt = 0;
    const pay = basePmt + extra;
    while (bal > 1e-6 && months < n + 12) {
      const i = bal * r;
      const prin = Math.min(bal, pay - i);
      totalInt += i; bal -= prin; months++;
    }
    return {
      balance: P, apr, years, baseMonthly: cz(basePmt), extraMonthly: extra, totalMonthly: cz(pay),
      payoffMonths: months, monthsSaved: Math.max(0, n - months),
      totalInterest: cz(totalInt), interestSaved: cz(Math.max(0, stdInterest - totalInt))
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Base monthly pmt : ' + fm(r.baseMonthly) + ' (+ extra ' + fm(r.extraMonthly) + ' = ' + fm(r.totalMonthly) + ')',
      'Payoff timeline  : ' + r.payoffMonths + ' months (saves ' + r.monthsSaved + ' months)',
      'Total interest   : ' + fm(r.totalInterest) + ' (saves ' + fm(r.interestSaved) + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "35000, 5.5%, 10, 100",
      modes: ["Repayment Plan"],
      code: true,
      placeholder: "Enter \"balance, apr%, years\" (optional 4th: extraMonthly)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
