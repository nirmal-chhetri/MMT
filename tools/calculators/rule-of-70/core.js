(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["rule-of-70"] = factory();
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

  function calculate(input, mode = 'Rate % → Years') {
    const t = checkStr(input, 'Enter a positive rate % (e.g., 3.5%) or years.');
    const [val] = parseNums(t, 1, 1, 'Enter 1 positive number.');
    if (val <= 0) throw new Error('Value must be greater than 0.');
    if (mode === 'Years → Required Rate %') {
      return { mode, years: val, rule70Rate: cz(70 / val), exactAnnualRate: cz((Math.pow(2, 1 / val) - 1) * 100), exactContRate: cz((Math.LN2 / val) * 100) };
    }
    return { mode, ratePct: val, rule70Years: cz(70 / val), exactAnnualYears: cz(Math.LN2 / Math.log(1 + val / 100)), exactContYears: cz((Math.LN2 * 100) / val) };
  }
  function format(input, mode = 'Rate % → Years') {
    const r = calculate(input, mode);
    if (mode === 'Years → Required Rate %') {
      return ['Target years     : ' + fmt(r.years, 3), 'Rule of 70 rate  : ' + fmt(r.rule70Rate, 4) + '%', 'Exact annual rate: ' + fmt(r.exactAnnualRate, 4) + '%'].join('\n');
    }
    return [
      'Growth / infl.   : ' + fmt(r.ratePct, 4) + '%',
      'Rule of 70 est.  : ' + fmt(r.rule70Years, 4) + ' years',
      'Exact (annual)   : ' + fmt(r.exactAnnualYears, 4) + ' years',
      'Exact (contin.)  : ' + fmt(r.exactContYears, 4) + ' years'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3.5%",
      modes: ["Rate % → Years","Years → Required Rate %"],
      code: true,
      placeholder: "Enter annual growth/inflation rate % (e.g., 3.5%) or years…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
