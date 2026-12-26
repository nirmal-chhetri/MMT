(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["noi-real-estate"] = factory();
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
    const t = checkStr(input, 'Enter "grossRent, vacancy%, operatingExpenses" (e.g., 48000, 5%, 14000).');
    const [gross, vacPct, opex, other = 0] = parseNums(t, 3, 4, 'Enter 3 or 4 values: "grossRent, vacancy%, operatingExpenses" (optional otherIncome).');
    if (gross < 0 || vacPct < 0 || vacPct > 100 || opex < 0 || other < 0) throw new Error('Values must be >= 0 and vacancy in [0%, 100%].');
    const vacancyLoss = cz(gross * vacPct / 100);
    const egi = cz(gross - vacancyLoss + other);
    const noi = cz(egi - opex);
    const oerPct = egi > 0 ? cz((opex / egi) * 100) : 0;
    return { gross, vacancyLoss, otherIncome: other, effectiveGrossIncome: egi, operatingExpenses: opex, noi, monthlyNoi: cz(noi / 12), oerPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Gross rent       : ' + fm(r.gross) + ' (− vacancy ' + fm(r.vacancyLoss) + ')',
      'Effective gross  : ' + fm(r.effectiveGrossIncome),
      'Operating exp.   : ' + fm(r.operatingExpenses) + ' (OER ' + fmt(r.oerPct, 2) + '%)',
      'Annual NOI       : ' + fm(r.noi) + ' (' + fm(r.monthlyNoi) + '/mo)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "48000, 5%, 14000",
      modes: ["Annual NOI"],
      code: true,
      placeholder: "Enter \"grossRent, vacancy%, operatingExpenses\" (optional 4th: otherIncome)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
