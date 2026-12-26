(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["coffee-ratio-calc"] = factory();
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

  function calculate(input, mode = 'From Coffee (g) & Ratio 1:X') {
    const t = checkStr(input, 'Enter "grams, ratio" (e.g., 30, 16 for 1:16).');
    const [val, ratio = 16] = parseNums(t, 1, 2, 'Enter 1 or 2 positive values: "amount, ratio".');
    if (val <= 0 || ratio <= 0) throw new Error('Amount and ratio must be greater than 0.');
    const waterMl = mode.startsWith('From Water') ? val : cz(val * ratio);
    const coffeeG = mode.startsWith('From Water') ? cz(val / ratio) : val;
    const yieldMl = cz(Math.max(0, waterMl - coffeeG * 2));
    return { mode, coffeeG, waterMl, ratio, yieldMl, cups240ml: cz(yieldMl / 240) };
  }
  function format(input, mode = 'From Coffee (g) & Ratio 1:X') {
    const r = calculate(input, mode);
    return [
      'Brew ratio       : 1 : ' + fmt(r.ratio, 2),
      'Coffee grounds   : ' + fmt(r.coffeeG, 2) + ' g',
      'Water            : ' + fmt(r.waterMl, 1) + ' mL',
      'Est. yield       : ' + fmt(r.yieldMl, 1) + ' mL (' + fmt(r.cups240ml, 2) + ' cups)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "30, 16",
      modes: ["From Coffee (g) & Ratio 1:X","From Water (mL) & Ratio 1:X"],
      code: true,
      placeholder: "Enter \"coffee_g, ratio\" (e.g., 30, 16 for 1:16 pour-over)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
