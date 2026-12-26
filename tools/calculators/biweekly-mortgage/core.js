(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["biweekly-mortgage"] = factory();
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
    const t = checkStr(input, 'Enter "principal, apr%, years" (e.g., 350000, 6.5%, 30).');
    const [P, apr, years] = parseNums(t, 3, 3, 'Enter 3 values: "principal, apr%, years".');
    if (P <= 0 || apr < 0 || apr > 50 || years <= 0 || years > 50) throw new Error('Principal/years must be > 0 and APR in [0%, 50%].');
    const nM = years * 12, rM = apr / 100 / 12;
    const monthly = rM === 0 ? P / nM : (P * rM * Math.pow(1 + rM, nM)) / (Math.pow(1 + rM, nM) - 1);
    const stdInterest = cz(monthly * nM - P);
    const biPmt = monthly / 2, rB = apr / 100 / 26;
    let bal = P, periods = 0, biInterest = 0;
    while (bal > 1e-6 && periods < years * 26 + 50) {
      const interest = bal * rB;
      const prin = Math.min(bal, biPmt - interest);
      biInterest += interest; bal -= prin; periods++;
    }
    const biYears = cz(periods / 26);
    return {
      principal: P, monthlyPayment: cz(monthly), biweeklyPayment: cz(biPmt),
      stdInterest, biweeklyInterest: cz(biInterest), interestSaved: cz(Math.max(0, stdInterest - biInterest)),
      biweeklyYears: biYears, yearsSaved: cz(Math.max(0, years - biYears))
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Monthly payment  : ' + fm(r.monthlyPayment) + ' (12/yr)',
      'Biweekly payment : ' + fm(r.biweeklyPayment) + ' (26/yr)',
      'Biweekly payoff  : ' + fmt(r.biweeklyYears, 2) + ' yrs (saves ' + fmt(r.yearsSaved, 2) + ' yrs)',
      'Standard interest: ' + fm(r.stdInterest),
      'Biweekly interest: ' + fm(r.biweeklyInterest) + ' (saves ' + fm(r.interestSaved) + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "350000, 6.5%, 30",
      modes: ["Monthly vs Biweekly"],
      code: true,
      placeholder: "Enter \"principal, apr%, years\" (e.g., 350000, 6.5%, 30)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
