(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["z-score-calc"] = factory();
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

  function erf(x) {
    const sign = x < 0 ? -1 : 1;
    const ax = Math.abs(x);
    const t = 1 / (1 + 0.3275911 * ax);
    const y = 1 - (((((1.061405429 * t - 1.453152027) * t + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t) * Math.exp(-ax * ax);
    return sign * y;
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter "x, mean, stdDev" (e.g., 85, 75, 5).');
    const [x, mean, sd] = parseNums(t, 3, 3, 'Enter 3 values: "x, mean, stdDev".');
    if (sd <= 0) throw new Error('Standard deviation must be greater than 0.');
    const z = cz((x - mean) / sd);
    const leftTail = cz(0.5 * (1 + erf(z / Math.SQRT2)));
    const rightTail = cz(1 - leftTail);
    const twoTailed = cz(2 * Math.min(leftTail, rightTail));
    return { x, mean, stdDev: sd, z, leftTail, rightTail, twoTailed, percentile: cz(leftTail * 100) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Z-score          : ' + fmt(r.z, 6),
      'Percentile       : ' + fmt(r.percentile, 4) + '%',
      'P(Z <= z) left   : ' + fmt(r.leftTail, 6),
      'P(Z > z) right   : ' + fmt(r.rightTail, 6),
      'Two-tailed p-val : ' + fmt(r.twoTailed, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "85, 75, 5",
      modes: ["Z-Score & Normal CDF"],
      code: true,
      placeholder: "Enter \"x, mean, stdDev\" (e.g., 85, 75, 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
