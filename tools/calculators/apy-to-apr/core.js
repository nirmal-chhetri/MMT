(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["apy-to-apr"] = factory();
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
  function aprOf(y, n) {
    return !Number.isFinite(n) ? Math.log(1 + y) * 100 : n * (Math.pow(1 + y, 1 / n) - 1) * 100;
  }
  function calculate(input, mode = 'Monthly (12/yr)') {
    const t = checkStr(input, 'Enter effective APY % (e.g., 6.1678% or 5%, 12).');
    const nums = parseNums(t, 1, 2, 'Enter 1 or 2 values: "apy%" or "apy%, compoundsPerYear".');
    const apy = nums[0];
    if (apy < 0 || apy > 1000) throw new Error('APY must be between 0% and 1000%.');
    const n = nums.length === 2 ? nums[1] : (FREQ[mode] ?? 12);
    if (nums.length === 2 && (!Number.isInteger(n) || n < 1 || n > 100000)) {
      throw new Error('Compounding frequency must be an integer between 1 and 100,000.');
    }
    const y = apy / 100;
    return {
      apy, compoundsPerYear: n, apr: cz(aprOf(y, n)),
      monthly: cz(aprOf(y, 12)), daily: cz(aprOf(y, 365)),
      quarterly: cz(aprOf(y, 4)), continuous: cz(aprOf(y, Infinity))
    };
  }
  function format(input, mode = 'Monthly (12/yr)') {
    const r = calculate(input, mode);
    const label = Number.isFinite(r.compoundsPerYear) ? r.compoundsPerYear + '/yr' : 'continuous';
    return [
      'Effective APY    : ' + fmt(r.apy, 4) + '%',
      'Nominal APR      : ' + fmt(r.apr, 4) + '% (' + label + ')',
      'Quarterly (4/yr) : ' + fmt(r.quarterly, 4) + '%',
      'Monthly (12/yr)  : ' + fmt(r.monthly, 4) + '%',
      'Daily (365/yr)   : ' + fmt(r.daily, 4) + '%',
      'Continuous       : ' + fmt(r.continuous, 4) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "6.1678%",
      modes: ["Monthly (12/yr)","Daily (365/yr)","Quarterly (4/yr)","Semiannual (2/yr)","Continuous"],
      code: true,
      placeholder: "Enter \"apy%\" or \"apy%, compoundsPerYear\" (e.g., 6.1678% or 5%, 12)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
