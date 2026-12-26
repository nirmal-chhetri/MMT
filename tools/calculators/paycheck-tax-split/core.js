(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["paycheck-tax-split"] = factory();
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

  function calculate(input, mode = 'Per Paycheck') {
    const t = checkStr(input, 'Enter "gross, federal%, state%, fica%" (e.g., 4000, 15%, 5%, 7.65%).');
    const [gross, fedPct, statePct = 0, ficaPct = 7.65, preTaxPct = 0] = parseNums(t, 2, 5, 'Enter 2 to 5 values: "gross, federal%, state%, fica%, preTax%".');
    if (gross < 0) throw new Error('Gross pay cannot be negative.');
    if (fedPct < 0 || statePct < 0 || ficaPct < 0 || preTaxPct < 0 || fedPct + statePct + ficaPct + preTaxPct > 100) {
      throw new Error('Tax and deduction percentages must be >= 0% and total <= 100%.');
    }
    const mult = mode === 'Annualized (26 biweekly)' ? 26 : 1;
    const base = cz(gross * mult);
    const preTax = cz(base * preTaxPct / 100);
    const taxable = cz(base - preTax);
    const federal = cz(taxable * fedPct / 100);
    const state = cz(taxable * statePct / 100);
    const fica = cz(base * ficaPct / 100);
    const totalTax = cz(federal + state + fica);
    const netPay = cz(base - preTax - totalTax);
    const effectiveTaxPct = base > 0 ? cz((totalTax / base) * 100) : 0;
    return { mode, gross: base, preTax, federal, state, fica, totalTax, netPay, effectiveTaxPct };
  }
  function format(input, mode = 'Per Paycheck') {
    const r = calculate(input, mode);
    return [
      'Gross pay        : ' + fm(r.gross),
      'Pre-tax contrib  : ' + fm(r.preTax),
      'Federal tax      : ' + fm(r.federal),
      'State tax        : ' + fm(r.state),
      'FICA (SS+Med)    : ' + fm(r.fica),
      'Total taxes      : ' + fm(r.totalTax) + ' (' + fmt(r.effectiveTaxPct, 2) + '%)',
      'Net take-home    : ' + fm(r.netPay)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "4000, 15%, 5%, 7.65%",
      modes: ["Per Paycheck","Annualized (26 biweekly)"],
      code: true,
      placeholder: "Enter \"gross, federal%, state%, fica%\" (optional 5th: preTax%)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
