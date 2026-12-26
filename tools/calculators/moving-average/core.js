(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["moving-average"] = factory();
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
    const t = checkStr(input, 'Enter "window; v1, v2, v3..." (e.g., 3; 10, 12, 15, 14, 18, 20).');
    const [head, rest] = t.split(';');
    if (!rest || !rest.trim()) throw new Error('Separate window size and series with a semicolon ";".');
    const w = parseNumToken(head.trim());
    const vals = rest.split(/[\s,]+/).filter(Boolean).map(parseNumToken);
    if (!Number.isInteger(w) || w < 1 || w > vals.length) throw new Error('Window must be an integer between 1 and series length (' + vals.length + ').');
    if (vals.length > 500) throw new Error('Enter at most 500 series values.');
    const sma = [];
    let sum = 0;
    for (let i = 0; i < vals.length; i++) {
      sum += vals[i];
      if (i >= w) sum -= vals[i - w];
      if (i >= w - 1) sma.push(cz(sum / w));
    }
    return { window: w, count: vals.length, sma, latest: sma[sma.length - 1] };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Window (k)       : ' + r.window + ' (from ' + r.count + ' points)',
      'Latest SMA       : ' + fmt(r.latest, 6),
      'SMA series       : ' + r.sma.map(x => fmt(x, 4)).join(', ')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "3; 10, 12, 15, 14, 18, 20",
      modes: ["Simple Moving Average"],
      code: true,
      placeholder: "Enter \"window; x1, x2, x3, ...\" (e.g., 3; 10, 12, 15, 14, 18, 20)…",
      limitText: 'Up to 2,048 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
