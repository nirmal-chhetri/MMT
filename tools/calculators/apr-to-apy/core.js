(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["apr-to-apy"] = factory();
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

  const FREQ = { 'Monthly (12/yr)': 12, 'Daily (365/yr)': 365, 'Quarterly (4/yr)': 4, 'Semiannual (2/yr)': 2, Continuous: Infinity };
  function apyOf(r, n) {
    return !Number.isFinite(n) ? (Math.exp(r) - 1) * 100 : (Math.pow(1 + r / n, n) - 1) * 100;
  }
  function calculate(input, mode = 'Monthly (12/yr)') {
    const t = checkStr(input, 'Enter nominal APR % (e.g., 6% or 6%, 12).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 values: "apr%" or "apr%, compoundsPerYear".');
    const apr = nums[0];
    if (apr < 0 || apr > 500) throw new Error('APR must be between 0% and 500%.');
    let n = nums.length === 2 ? nums[1] : (FREQ[mode] ?? 12);
    if (nums.length === 2 && (!Number.isInteger(n) || n < 1 || n > 100000)) {
      throw new Error('Compounding frequency must be an integer between 1 and 100,000.');
    }
    const r = apr / 100;
    return {
      apr, compoundsPerYear: n, apy: cz(apyOf(r, n)),
      monthly: cz(apyOf(r, 12)), daily: cz(apyOf(r, 365)),
      quarterly: cz(apyOf(r, 4)), continuous: cz(apyOf(r, Infinity))
    };
  }
  function format(input, mode = 'Monthly (12/yr)') {
    const r = calculate(input, mode);
    const label = Number.isFinite(r.compoundsPerYear) ? r.compoundsPerYear + '/yr' : 'continuous';
    return [
      'Nominal APR      : ' + fmt(r.apr, 4) + '%',
      'Effective APY    : ' + fmt(r.apy, 4) + '% (' + label + ')',
      'Quarterly (4/yr) : ' + fmt(r.quarterly, 4) + '%',
      'Monthly (12/yr)  : ' + fmt(r.monthly, 4) + '%',
      'Daily (365/yr)   : ' + fmt(r.daily, 4) + '%',
      'Continuous       : ' + fmt(r.continuous, 4) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "6%",
      modes: ["Monthly (12/yr)","Daily (365/yr)","Quarterly (4/yr)","Semiannual (2/yr)","Continuous"],
      code: true,
      placeholder: "Enter \"apr%\" or \"apr%, compoundsPerYear\" (e.g., 6% or 6%, 12)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
