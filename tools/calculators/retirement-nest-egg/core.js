(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["retirement-nest-egg"] = factory();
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
    const t = checkStr(input, 'Enter "currentSavings, monthlyContrib, annualReturn%, years" (e.g., 50000, 1000, 7%, 25).');
    const [principal, monthly, ratePct, years] = parseNums(t, 4, 4, 'Enter 4 values: "currentSavings, monthlyContrib, annualReturn%, years".');
    if (principal < 0 || monthly < 0 || years <= 0 || years > 100 || ratePct < -50 || ratePct > 100) {
      throw new Error('Savings/contributions must be >= 0, years in (0, 100], and return in [-50%, 100%].');
    }
    const n = years * 12;
    const r = ratePct / 100 / 12;
    const growthFactor = Math.pow(1 + r, n);
    const fvPrincipal = cz(principal * growthFactor);
    const fvContribs = r === 0 ? cz(monthly * n) : cz(monthly * ((growthFactor - 1) / r));
    const nestEgg = cz(fvPrincipal + fvContribs);
    const totalContributed = cz(principal + monthly * n);
    const totalGrowth = cz(nestEgg - totalContributed);
    return {
      principal, monthly, ratePct, years, nestEgg, totalContributed, totalGrowth,
      safeAnnual4Pct: cz(nestEgg * 0.04), safeMonthly4Pct: cz((nestEgg * 0.04) / 12)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Projected balance: ' + fm(r.nestEgg),
      'Total contributed: ' + fm(r.totalContributed),
      'Investment growth: ' + fm(r.totalGrowth),
      '4% annual draw   : ' + fm(r.safeAnnual4Pct) + '/yr (' + fm(r.safeMonthly4Pct) + '/mo)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "50000, 1000, 7%, 25",
      modes: ["Project Nest Egg"],
      code: true,
      placeholder: "Enter \"currentSavings, monthlyContrib, annualReturn%, years\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
