(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["weighted-average"] = factory();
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

  function calculate(input) {
    const t = checkStr(input, 'Enter value:weight pairs, one per line (e.g., 90:0.3).');
    const lines = t.split(/[\n;]+/).map(l => l.trim()).filter(Boolean);
    if (lines.length < 1 || lines.length > 200) throw new Error('Enter between 1 and 200 value:weight pairs.');
    let weightedSum = 0, totalWeight = 0, rawSum = 0;
    const pairs = lines.map(line => {
      const parts = line.split(/[:,\s]+/).filter(Boolean);
      if (parts.length !== 2) throw new Error('Each entry must have "value:weight" or "value, weight" ("' + line + '").');
      const v = parseNumToken(parts[0]), w = parseNumToken(parts[1]);
      if (w < 0) throw new Error('Weights cannot be negative.');
      weightedSum += v * w;
      totalWeight += w;
      rawSum += v;
      return { value: v, weight: w };
    });
    if (totalWeight <= 0) throw new Error('Sum of weights must be greater than 0.');
    return {
      count: pairs.length, totalWeight: cz(totalWeight),
      weightedSum: cz(weightedSum), weightedAverage: cz(weightedSum / totalWeight),
      unweightedAverage: cz(rawSum / pairs.length)
    };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Entries          : ' + r.count,
      'Total weight     : ' + fmt(r.totalWeight, 6),
      'Weighted sum     : ' + fmt(r.weightedSum, 6),
      'Weighted average : ' + fmt(r.weightedAverage, 6),
      'Unweighted mean  : ' + fmt(r.unweightedAverage, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "90:0.3\n85:0.4\n95:0.3",
      modes: ["Weighted Average"],
      code: true,
      placeholder: "One pair per line as \"value:weight\" or \"value, weight\" (e.g., 90:0.3)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
