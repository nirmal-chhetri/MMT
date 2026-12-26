(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["inventory-turnover"] = factory();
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

  function calculate(input, mode = 'COGS & Average Inventory') {
    const t = checkStr(input, 'Enter "cogs, avgInventory" (e.g., 450000, 75000).');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("cogs, avgInv") or 3 values ("cogs, beginInv, endInv").');
    const cogs = nums[0];
    const avgInv = nums.length === 3 ? cz((nums[1] + nums[2]) / 2) : nums[1];
    if (cogs < 0 || avgInv <= 0) throw new Error('COGS must be >= 0 and average inventory > 0.');
    const turnover = cz(cogs / avgInv);
    const dio = turnover > 0 ? cz(365 / turnover) : null;
    return { mode, cogs, avgInventory: avgInv, turnover, dioDays: dio };
  }
  function format(input, mode = 'COGS & Average Inventory') {
    const r = calculate(input, mode);
    return [
      'Annual COGS      : ' + fm(r.cogs),
      'Avg inventory    : ' + fm(r.avgInventory),
      'Turnover ratio   : ' + fmt(r.turnover, 4) + '× / year',
      'Days inv. (DIO)  : ' + (r.dioDays === null ? 'N/A (0 COGS)' : fmt(r.dioDays, 2) + ' days')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "450000, 75000",
      modes: ["COGS & Average Inventory","COGS, Begin Inv., End Inv."],
      code: true,
      placeholder: "Enter \"cogs, avgInventory\" or \"cogs, beginInv, endInv\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
