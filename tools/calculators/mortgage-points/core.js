(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mortgage-points"] = factory();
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

  function pmt(P, apr, yrs) {
    const n = yrs * 12, r = apr / 100 / 12;
    return r === 0 ? P / n : (P * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "loan, baseRate%, newRate%, points, years" (e.g., 400000, 6.75%, 6.25%, 2, 30).');
    const [loan, baseRate, newRate, points, years = 30] = parseNums(t, 4, 5, 'Enter 4 or 5 values: "loan, baseRate%, newRate%, points, years".');
    if (loan <= 0 || baseRate < 0 || newRate < 0 || points <= 0 || years <= 0 || years > 50) throw new Error('Loan/points/years must be > 0 and rates >= 0%.');
    if (newRate >= baseRate) throw new Error('New rate must be lower than base rate to save on payments.');
    const pointsCost = cz(loan * (points / 100));
    const basePmt = cz(pmt(loan, baseRate, years)), newPmt = cz(pmt(loan, newRate, years));
    const monthlySavings = cz(basePmt - newPmt);
    const breakEvenMonths = cz(pointsCost / monthlySavings);
    const lifetimeNetSavings = cz(monthlySavings * years * 12 - pointsCost);
    return { loan, pointsCost, basePmt, newPmt, monthlySavings, breakEvenMonths, breakEvenYears: cz(breakEvenMonths / 12), lifetimeNetSavings };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Upfront points   : ' + fm(r.pointsCost),
      'Base / New pmt   : ' + fm(r.basePmt) + ' → ' + fm(r.newPmt) + '/mo',
      'Monthly savings  : ' + fm(r.monthlySavings),
      'Break-even time  : ' + fmt(r.breakEvenMonths, 1) + ' months (' + fmt(r.breakEvenYears, 2) + ' yrs)',
      'Full-term net sav: ' + fm(r.lifetimeNetSavings)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "400000, 6.75%, 6.25%, 2, 30",
      modes: ["Points Break-Even"],
      code: true,
      placeholder: "Enter \"loan, baseRate%, newRate%, points, years\" (e.g., 400000, 6.75%, 6.25%, 2, 30)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
