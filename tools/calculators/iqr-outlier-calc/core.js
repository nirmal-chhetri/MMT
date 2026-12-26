(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["iqr-outlier-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 2048;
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
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 2,048 byte limit.');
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

  function quantile(sorted, q) {
    const pos = q * (sorted.length - 1), lo = Math.floor(pos), hi = Math.ceil(pos);
    return cz(sorted[lo] + (pos - lo) * (sorted[hi] - sorted[lo]));
  }
  function calculate(input) {
    const t = checkStr(input, 'Enter at least 4 numbers (e.g., 10, 12, 14, 15, 16, 18, 19, 20, 48).');
    const vals = t.split(/[\s,;]+/).filter(Boolean).map(parseNumToken).sort((a, b) => a - b);
    if (vals.length < 4 || vals.length > 500) throw new Error('Enter between 4 and 500 numbers.');
    const q1 = quantile(vals, 0.25), median = quantile(vals, 0.5), q3 = quantile(vals, 0.75);
    const iqr = cz(q3 - q1);
    const lowerFence = cz(q1 - 1.5 * iqr), upperFence = cz(q3 + 1.5 * iqr);
    const outliers = vals.filter(v => v < lowerFence || v > upperFence);
    return { count: vals.length, min: vals[0], q1, median, q3, max: vals[vals.length - 1], iqr, lowerFence, upperFence, outliers };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Q1 / Median / Q3 : ' + fmt(r.q1, 4) + ' / ' + fmt(r.median, 4) + ' / ' + fmt(r.q3, 4),
      'IQR (Q3 − Q1)    : ' + fmt(r.iqr, 6),
      '1.5×IQR fences   : [' + fmt(r.lowerFence, 4) + ', ' + fmt(r.upperFence, 4) + ']',
      'Outliers (' + r.outliers.length + ')     : ' + (r.outliers.length ? r.outliers.map(x => fmt(x, 4)).join(', ') : 'None')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 12, 14, 15, 16, 18, 19, 20, 48",
      modes: ["Quartiles & Outliers"],
      code: true,
      placeholder: "Enter at least 4 numbers separated by commas or spaces…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
