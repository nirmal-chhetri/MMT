(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["confidence-interval"] = factory();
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

  const ZMAP = {
    '90% Confidence (z=1.645)': { pct: 90, z: 1.6448536269514722 },
    '95% Confidence (z=1.96)': { pct: 95, z: 1.959963984540054 },
    '99% Confidence (z=2.576)': { pct: 99, z: 2.5758293035489004 },
    '99.9% Confidence (z=3.291)': { pct: 99.9, z: 3.2905267314919255 }
  };
  function calculate(input, mode = '95% Confidence (z=1.96)') {
    const t = checkStr(input, 'Enter "mean, stdDev, sampleSize" (e.g., 50, 10, 100).');
    const [mean, sd, n] = parseNums(t, 3, 3, 'Enter 3 values: "mean, stdDev, sampleSize".');
    if (sd < 0 || !Number.isInteger(n) || n < 1) throw new Error('Standard deviation must be >= 0 and sample size an integer >= 1.');
    const conf = ZMAP[mode] || ZMAP['95% Confidence (z=1.96)'];
    const se = cz(sd / Math.sqrt(n));
    const moe = cz(conf.z * se);
    return { mode, confidencePct: conf.pct, zCritical: conf.z, mean, stdDev: sd, n, standardError: se, marginOfError: moe, lower: cz(mean - moe), upper: cz(mean + moe) };
  }
  function format(input, mode = '95% Confidence (z=1.96)') {
    const r = calculate(input, mode);
    return [
      'Confidence level : ' + r.confidencePct + '% (z* = ' + fmt(r.zCritical, 4) + ')',
      'Standard error   : ' + fmt(r.standardError, 6),
      'Margin of error  : ±' + fmt(r.marginOfError, 6),
      'Interval         : [' + fmt(r.lower, 6) + ', ' + fmt(r.upper, 6) + ']'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "50, 10, 100",
      modes: ["95% Confidence (z=1.96)","90% Confidence (z=1.645)","99% Confidence (z=2.576)","99.9% Confidence (z=3.291)"],
      code: true,
      placeholder: "Enter \"mean, stdDev, sampleSize\" (e.g., 50, 10, 100)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
