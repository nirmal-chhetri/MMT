(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dividend-yield"] = factory();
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
    const t = checkStr(input, 'Enter "sharePrice, annualDividend" (optional 3rd: shares), e.g., 80, 3.20, 100.');
    const [price, annualDiv, shares = 100] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "sharePrice, annualDividend" (optional shares).');
    if (price <= 0 || annualDiv < 0 || shares < 0) throw new Error('Share price must be > 0 and dividend/shares >= 0.');
    const yieldPct = cz((annualDiv / price) * 100);
    const annualIncome = cz(annualDiv * shares);
    return {
      price, annualDiv, shares, yieldPct,
      positionValue: cz(price * shares),
      annualIncome, quarterlyIncome: cz(annualIncome / 4), monthlyIncome: cz(annualIncome / 12)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Share price      : ' + fm(r.price) + ' × ' + fmt(r.shares, 4) + ' shares = ' + fm(r.positionValue),
      'Annual dividend  : ' + fm(r.annualDiv) + '/share',
      'Dividend yield   : ' + fmt(r.yieldPct, 4) + '%',
      'Annual income    : ' + fm(r.annualIncome),
      'Quarterly income : ' + fm(r.quarterlyIncome),
      'Monthly average  : ' + fm(r.monthlyIncome)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "80, 3.20, 100",
      modes: ["Yield & Income"],
      code: true,
      placeholder: "Enter \"sharePrice, annualDividend\" (optional 3rd: shares)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
