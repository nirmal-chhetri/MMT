(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["annuity-payout"] = factory();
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

  function calculate(input, mode = 'Ordinary Annuity (end of period)') {
    const t = checkStr(input, 'Enter "principal, annualRate%, years" (optional 4th: paymentsPerYear), e.g., 250000, 5%, 20, 12.');
    const [principal, ratePct, years, freq = 12] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "principal, annualRate%, years" (optional paymentsPerYear).');
    if (principal <= 0 || years <= 0 || years > 100 || !Number.isInteger(freq) || freq < 1 || freq > 365 || ratePct < 0 || ratePct > 100) {
      throw new Error('Principal/years must be > 0, rate in [0, 100%], and frequency an integer 1–365.');
    }
    const n = years * freq;
    const r = (ratePct / 100) / freq;
    let payout = r === 0 ? principal / n : principal * r / (1 - Math.pow(1 + r, -n));
    if (mode === 'Annuity Due (start of period)' && r > 0) payout = payout / (1 + r);
    const totalPayout = cz(payout * n);
    return { mode, principal, ratePct, years, paymentsPerYear: freq, totalPayments: n, payout: cz(payout), totalPayout, totalInterest: cz(totalPayout - principal) };
  }
  function format(input, mode = 'Ordinary Annuity (end of period)') {
    const r = calculate(input, mode);
    return [
      'Principal        : ' + fm(r.principal) + ' @ ' + fmt(r.ratePct, 3) + '%',
      'Schedule         : ' + r.totalPayments + ' payments (' + r.paymentsPerYear + '/yr × ' + r.years + ' yrs)',
      'Periodic payout  : ' + fm(r.payout),
      'Total payout     : ' + fm(r.totalPayout),
      'Total interest   : ' + fm(r.totalInterest)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "250000, 5%, 20, 12",
      modes: ["Ordinary Annuity (end of period)","Annuity Due (start of period)"],
      code: true,
      placeholder: "Enter \"principal, annualRate%, years\" (optional 4th: paymentsPerYear)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
