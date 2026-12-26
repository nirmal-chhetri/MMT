(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gross-margin"] = factory();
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
    const t = checkStr(input, 'Enter "revenue, cogs" (e.g., 120000, 72000).');
    const [revenue, cogs] = parseNums(t, 2, 2, 'Enter 2 values: "revenue, cogs".');
    if (revenue <= 0 || cogs < 0) throw new Error('Revenue must be > 0 and COGS >= 0.');
    const grossProfit = cz(revenue - cogs);
    const grossMarginPct = cz((grossProfit / revenue) * 100);
    const markupPct = cogs > 0 ? cz((grossProfit / cogs) * 100) : null;
    return { revenue, cogs, grossProfit, grossMarginPct, markupPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Revenue          : ' + fm(r.revenue),
      'COGS             : ' + fm(r.cogs),
      'Gross profit     : ' + fm(r.grossProfit),
      'Gross margin     : ' + fmt(r.grossMarginPct, 4) + '%',
      'Markup on COGS   : ' + (r.markupPct === null ? 'N/A (COGS = 0)' : fmt(r.markupPct, 4) + '%')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "120000, 72000",
      modes: ["From Revenue & COGS"],
      code: true,
      placeholder: "Enter \"revenue, cogs\" (e.g., 120000, 72000)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
