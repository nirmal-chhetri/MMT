(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["percentile-rank"] = factory();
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

  function calculate(input, mode = 'Rank of Value (target; data...)') {
    const t = checkStr(input, 'Enter "target; v1, v2, v3..." (e.g., 85; 60, 70, 75, 80, 85, 90, 95).');
    const [head, rest] = t.split(';');
    if (!rest || !rest.trim()) throw new Error('Separate target/percentile and dataset with a semicolon ";".');
    const target = parseNumToken(head.trim());
    const data = rest.split(/[\s,]+/).filter(Boolean).map(parseNumToken).sort((a, b) => a - b);
    if (data.length < 1 || data.length > 500) throw new Error('Enter between 1 and 500 dataset values.');
    if (mode.startsWith('Value at Percentile')) {
      if (target < 0 || target > 100) throw new Error('Percentile must be between 0 and 100.');
      const pos = (target / 100) * (data.length - 1);
      const lo = Math.floor(pos), hi = Math.ceil(pos);
      const value = cz(data[lo] + (pos - lo) * (data[hi] - data[lo]));
      return { mode, percentile: target, value, count: data.length, min: data[0], max: data[data.length - 1] };
    }
    let below = 0, equal = 0;
    for (const v of data) { if (v < target) below++; else if (v === target) equal++; }
    const rankPct = cz(((below + 0.5 * equal) / data.length) * 100);
    return { mode, target, count: data.length, below, equal, percentileRank: rankPct };
  }
  function format(input, mode = 'Rank of Value (target; data...)') {
    const r = calculate(input, mode);
    if (mode.startsWith('Value at Percentile')) {
      return ['P' + fmt(r.percentile, 2) + ' value        : ' + fmt(r.value, 6), 'Dataset size     : ' + r.count + ' (range ' + fmt(r.min, 4) + ' .. ' + fmt(r.max, 4) + ')'].join('\n');
    }
    return ['Target value     : ' + fmt(r.target, 6), 'Percentile rank  : ' + fmt(r.percentileRank, 4) + '%', 'Below / Equal    : ' + r.below + ' below, ' + r.equal + ' equal (of ' + r.count + ')'].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "85; 60, 70, 75, 80, 85, 90, 95",
      modes: ["Rank of Value (target; data...)","Value at Percentile (p%; data...)"],
      code: true,
      placeholder: "Enter \"target; v1, v2, v3, ...\" (semicolon separates target from dataset)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
