(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ltv-ratio-calc"] = factory();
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
    const t = checkStr(input, 'Enter "loanAmount, propertyValue" (e.g., 320000, 400000).');
    const [loan, value] = parseNums(t, 2, 2, 'Enter 2 values: "loanAmount, propertyValue".');
    if (loan < 0 || value <= 0) throw new Error('Loan must be >= 0 and property value > 0.');
    const ltvPct = cz((loan / value) * 100);
    const equity = cz(value - loan);
    const equityPct = cz((equity / value) * 100);
    const pmiStatus = ltvPct > 80 ? 'PMI typically required (> 80% LTV)' : 'No conventional PMI (<= 80% LTV)';
    return { loan, propertyValue: value, ltvPct, equity, equityPct, pmiRequired: ltvPct > 80, pmiStatus };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Loan amount      : ' + fm(r.loan),
      'Property value   : ' + fm(r.propertyValue),
      'LTV ratio        : ' + fmt(r.ltvPct, 2) + '%',
      'Owner equity     : ' + fm(r.equity) + ' (' + fmt(r.equityPct, 2) + '%)',
      'PMI check        : ' + r.pmiStatus
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "320000, 400000",
      modes: ["LTV Ratio"],
      code: true,
      placeholder: "Enter \"loanAmount, propertyValue\" (e.g., 320000, 400000)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
