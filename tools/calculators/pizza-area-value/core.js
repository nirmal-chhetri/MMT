(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pizza-area-value"] = factory();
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
    const t = checkStr(input, 'Enter "diam1, price1, diam2, price2" (e.g., 12, 14, 16, 19).');
    const [d1, p1, d2, p2] = parseNums(t, 4, 4, 'Enter 4 positive values: "diam1, price1, diam2, price2".');
    if (d1 <= 0 || p1 <= 0 || d2 <= 0 || p2 <= 0) throw new Error('Diameters and prices must be > 0.');
    const a1 = cz(Math.PI * (d1 / 2) * (d1 / 2)), a2 = cz(Math.PI * (d2 / 2) * (d2 / 2));
    const c1 = cz(p1 / a1), c2 = cz(p2 / a2);
    const better = Math.abs(c1 - c2) < 1e-9 ? 'Tie' : c1 < c2 ? 'Pizza 1' : 'Pizza 2';
    const savingsPct = cz((Math.abs(c1 - c2) / Math.max(c1, c2)) * 100);
    return { d1, p1, area1: a1, costPerSqIn1: c1, d2, p2, area2: a2, costPerSqIn2: c2, better, savingsPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Pizza 1 (' + fmt(r.d1, 1) + '")   : ' + fmt(r.area1, 2) + ' in²  (' + fmt(r.costPerSqIn1, 4) + '/in²)',
      'Pizza 2 (' + fmt(r.d2, 1) + '")   : ' + fmt(r.area2, 2) + ' in²  (' + fmt(r.costPerSqIn2, 4) + '/in²)',
      'Better value     : ' + r.better + ' (' + fmt(r.savingsPct, 2) + '% cheaper per in²)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "12, 14, 16, 19",
      modes: ["Compare 2 Pizzas (d1, price1, d2, price2)"],
      code: true,
      placeholder: "Enter \"diam1_in, price1, diam2_in, price2\" (e.g., 12, 14, 16, 19)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
