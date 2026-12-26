(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["dollar-cost-avg"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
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
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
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

  function calculate(input, mode = 'Amount : Price per Buy') {
    const t = checkStr(input, 'Enter buys one per line as "dollars:price" (e.g., 500:100).');
    const lines = t.split(/[\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 1 || lines.length > 200) throw new Error('Enter 1 to 200 buy entries.');
    let totalInvested = 0, totalShares = 0, sumPrice = 0;
    for (const ln of lines) {
      const p = ln.split(/[:,\s]+/).filter(Boolean);
      if (p.length !== 2) throw new Error('Each line must be a pair "amount:price" ("' + ln + '").');
      const a = parseNumToken(p[0]), price = parseNumToken(p[1]);
      if (a <= 0 || price <= 0) throw new Error('Amounts, shares, and prices must be > 0.');
      const sh = mode.startsWith('Shares') ? a : a / price;
      const inv = mode.startsWith('Shares') ? a * price : a;
      totalInvested += inv; totalShares += sh; sumPrice += price;
    }
    return {
      mode, buys: lines.length, totalInvested: cz(totalInvested), totalShares: cz(totalShares),
      avgCostBasis: cz(totalInvested / totalShares), avgMarketPrice: cz(sumPrice / lines.length)
    };
  }
  function format(input, mode = 'Amount : Price per Buy') {
    const r = calculate(input, mode);
    return [
      'Total buys       : ' + r.buys,
      'Total invested   : ' + fm(r.totalInvested),
      'Total shares     : ' + fmt(r.totalShares, 6),
      'Avg cost/share   : ' + fm(r.avgCostBasis),
      'Simple avg price : ' + fm(r.avgMarketPrice)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "500:100\n500:80\n500:125",
      modes: ["Amount : Price per Buy","Shares : Price per Buy"],
      code: true,
      placeholder: "One buy per line as \"dollars:price\" (e.g., 500:100)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
