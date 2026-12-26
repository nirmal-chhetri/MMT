(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rent-vs-buy-ratio"] = factory();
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
    const t = checkStr(input, 'Enter "homePrice, monthlyRent" (e.g., 420000, 2200).');
    const [homePrice, monthlyRent] = parseNums(t, 2, 2, 'Enter 2 values: "homePrice, monthlyRent".');
    if (homePrice <= 0 || monthlyRent <= 0) throw new Error('Home price and monthly rent must be greater than 0.');
    const annualRent = cz(monthlyRent * 12);
    const ratio = cz(homePrice / annualRent);
    const grossYieldPct = cz((annualRent / homePrice) * 100);
    const onePercentRent = cz(homePrice * 0.01);
    const signal = ratio < 15 ? 'Typically favors buying (< 15)' : ratio <= 20 ? 'Borderline — depends on horizon (15–20)' : 'Typically favors renting (> 20)';
    return { homePrice, monthlyRent, annualRent, priceToRentRatio: ratio, grossYieldPct, onePercentRent, signal };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Home price       : ' + fm(r.homePrice),
      'Annual rent      : ' + fm(r.annualRent) + ' (' + fm(r.monthlyRent) + '/mo)',
      'Price/rent ratio : ' + fmt(r.priceToRentRatio, 2),
      'Gross rent yield : ' + fmt(r.grossYieldPct, 2) + '%',
      '1% rule rent     : ' + fm(r.onePercentRent) + '/mo',
      'Rule of thumb    : ' + r.signal
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "420000, 2200",
      modes: ["Price-to-Rent Analysis"],
      code: true,
      placeholder: "Enter \"homePrice, monthlyRent\" (e.g., 420000, 2200)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
