(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ltv-cac-ratio"] = factory();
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
    const t = checkStr(input, 'Enter "arpuMonthly, grossMargin%, monthlyChurn%, cac" (e.g., 80, 75%, 3%, 600).');
    const [arpu, gmPct, churnPct, cac] = parseNums(t, 4, 4, 'Enter 4 values: "arpuMonthly, grossMargin%, monthlyChurn%, cac".');
    if (arpu <= 0 || gmPct <= 0 || gmPct > 100 || churnPct <= 0 || churnPct > 100 || cac <= 0) {
      throw new Error('ARPU and CAC must be > 0; gross margin and churn in (0%, 100%].');
    }
    const monthlyGrossProfit = cz(arpu * (gmPct / 100));
    const ltv = cz(monthlyGrossProfit / (churnPct / 100));
    const ratio = cz(ltv / cac);
    const paybackMonths = cz(cac / monthlyGrossProfit);
    const health = ratio >= 3 ? 'Strong (>= 3:1 benchmark)' : ratio >= 1 ? 'Marginal (1:1–3:1)' : 'Unsustainable (< 1:1)';
    return { arpu, gmPct, churnPct, cac, monthlyGrossProfit, ltv, ratio, paybackMonths, health };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Customer LTV     : ' + fm(r.ltv),
      'CAC              : ' + fm(r.cac),
      'LTV : CAC ratio  : ' + fmt(r.ratio, 2) + ' : 1',
      'CAC payback      : ' + fmt(r.paybackMonths, 2) + ' months',
      'Unit economics   : ' + r.health
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "80, 75%, 3%, 600",
      modes: ["From ARPU, Margin%, Churn%, CAC"],
      code: true,
      placeholder: "Enter \"arpuMonthly, grossMargin%, monthlyChurn%, cac\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
