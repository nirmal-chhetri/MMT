(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ebay-margin-calc"] = factory();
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
    const t = checkStr(input, 'Enter "soldPrice, itemCost, shippingCost" (optional: fee%, fixedFee), e.g., 85, 35, 8, 13.25%.');
    const [sold, cost, ship = 0, feePct = 13.25, fixed = 0.30] = parseNums(t, 2, 5, 'Enter 2 to 5 values: "soldPrice, itemCost, shippingCost, fee%, fixedFee".');
    if (sold <= 0 || cost < 0 || ship < 0 || feePct < 0 || feePct > 100 || fixed < 0) throw new Error('Sold price must be > 0 and costs/fees >= 0.');
    const fee = cz(sold * (feePct / 100) + fixed);
    const netProfit = cz(sold - cost - ship - fee);
    const marginPct = cz((netProfit / sold) * 100);
    const roiPct = cost + ship > 0 ? cz((netProfit / (cost + ship)) * 100) : null;
    return { sold, cost, ship, fee, netProfit, marginPct, roiPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Sold price       : ' + fm(r.sold),
      'Marketplace fees : ' + fm(r.fee),
      'Item + shipping  : ' + fm(r.cost + r.ship),
      'Net profit       : ' + fm(r.netProfit) + ' (' + fmt(r.marginPct, 2) + '% margin)',
      'ROI on cost      : ' + (r.roiPct === null ? 'N/A' : fmt(r.roiPct, 2) + '%')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "85, 35, 8, 13.25%",
      modes: ["eBay Profit Breakdown"],
      code: true,
      placeholder: "Enter \"soldPrice, itemCost, shippingCost\" (optional: fee%, fixedFee)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
