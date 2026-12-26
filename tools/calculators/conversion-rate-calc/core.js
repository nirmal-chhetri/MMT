(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["conversion-rate-calc"] = factory();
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
    const t = checkStr(input, 'Enter "visitors, conversions" (optional 3rd: avgOrderValue), e.g., 4500, 135, 65.');
    const [visitors, conv, aov = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "visitors, conversions" (optional avgOrderValue).');
    if (visitors <= 0 || conv < 0 || aov < 0) throw new Error('Visitors must be > 0 and conversions/AOV >= 0.');
    const cvrPct = cz((conv / visitors) * 100);
    const totalRev = cz(conv * aov);
    const rpv = cz(totalRev / visitors);
    return { visitors, conversions: conv, cvrPct, visitorsPerConv: conv > 0 ? cz(visitors / conv) : null, totalRevenue: totalRev, revenuePerVisitor: rpv };
  }
  function format(input) {
    const r = calculate(input);
    const lines = [
      'Conversion rate  : ' + fmt(r.cvrPct, 4) + '% (' + fmt(r.conversions, 0) + ' / ' + fmt(r.visitors, 0) + ')',
      'Visitors / conv. : ' + (r.visitorsPerConv === null ? 'N/A' : fmt(r.visitorsPerConv, 2))
    ];
    if (r.totalRevenue > 0) lines.push('Total revenue    : ' + fm(r.totalRevenue), 'Rev. per visitor : ' + fm(r.revenuePerVisitor));
    return lines.join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "4500, 135, 65",
      modes: ["Conversion Rate"],
      code: true,
      placeholder: "Enter \"visitors, conversions\" (optional 3rd: avgOrderValue)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
