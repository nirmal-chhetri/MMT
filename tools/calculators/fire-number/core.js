(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fire-number"] = factory();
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
    const t = checkStr(input, 'Enter "annualExpenses, withdrawalRate%" (optional: currentPortfolio), e.g., 48000, 4%, 250000.');
    const [annualExpenses, swr = 4, current = 0] = parseNums(t, 1, 3, 'Enter 1 to 3 values: "annualExpenses, withdrawalRate%, currentPortfolio".');
    if (annualExpenses <= 0 || swr <= 0 || swr > 25 || current < 0) {
      throw new Error('Annual expenses must be > 0, withdrawal rate in (0, 25%], and portfolio >= 0.');
    }
    const factor = 100 / swr;
    const fireNumber = cz(annualExpenses * factor);
    const leanFire = cz(fireNumber * 0.75);
    const fatFire = cz(fireNumber * 1.5);
    const remaining = cz(Math.max(0, fireNumber - current));
    const progressPct = cz(Math.min(100, (current / fireNumber) * 100));
    return { annualExpenses, withdrawalRatePct: swr, multiplier: cz(factor), fireNumber, leanFire, fatFire, currentPortfolio: current, remaining, progressPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Annual expenses  : ' + fm(r.annualExpenses) + ' @ ' + fmt(r.withdrawalRatePct, 2) + '% SWR (' + fmt(r.multiplier, 2) + '×)',
      'FIRE number      : ' + fm(r.fireNumber),
      'Lean FIRE (75%)  : ' + fm(r.leanFire),
      'Fat FIRE (150%)  : ' + fm(r.fatFire),
      'Progress         : ' + fmt(r.progressPct, 2) + '% (remaining: ' + fm(r.remaining) + ')'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "48000, 4%, 250000",
      modes: ["FIRE Target"],
      code: true,
      placeholder: "Enter \"annualExpenses, withdrawalRate%\" (optional 3rd: currentPortfolio)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
