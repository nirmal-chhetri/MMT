(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["stock-return-calc"] = factory();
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
    const t = checkStr(input, 'Enter "buyPrice, sellPrice, shares" (optional: dividends, years).');
    const [buy, sell, shares, divs = 0, years = 0] = parseNums(t, 3, 5, 'Enter 3 to 5 values: "buyPrice, sellPrice, shares, dividends, years".');
    if (buy <= 0 || sell < 0 || shares <= 0 || divs < 0 || years < 0) throw new Error('Buy price and shares must be > 0; sell/dividends/years >= 0.');
    const costBasis = cz(buy * shares), proceeds = cz(sell * shares), capGain = cz(proceeds - costBasis);
    const totalProfit = cz(capGain + divs), totalReturnPct = cz((totalProfit / costBasis) * 100);
    const cagrPct = years > 0 && proceeds + divs > 0 ? cz((Math.pow((proceeds + divs) / costBasis, 1 / years) - 1) * 100) : null;
    return { costBasis, proceeds, capGain, dividends: divs, totalProfit, totalReturnPct, cagrPct };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Cost basis       : ' + fm(r.costBasis),
      'Sale proceeds    : ' + fm(r.proceeds),
      'Capital gain     : ' + fm(r.capGain),
      'Dividends        : ' + fm(r.dividends),
      'Total profit     : ' + fm(r.totalProfit) + ' (' + fmt(r.totalReturnPct, 2) + '%)'
    ];
    if (r.cagrPct !== null) lines.push('Annualized CAGR  : ' + fmt(r.cagrPct, 2) + '%');
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "100, 145, 50, 120",
      modes: ["Total Return"],
      code: true,
      placeholder: "Enter \"buyPrice, sellPrice, shares\" (optional 4th: dividends, 5th: years)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
