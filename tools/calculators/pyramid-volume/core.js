(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["pyramid-volume"] = factory();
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
    const t = checkStr(input, 'Enter "baseLen, baseWid, height" or "baseSide, height" (e.g., 6, 6, 4).');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("side, height") or 3 values ("length, width, height").');
    const [l, w, h] = nums.length === 2 ? [nums[0], nums[0], nums[1]] : nums;
    if (l <= 0 || w <= 0 || h <= 0) throw new Error('Base dimensions and height must be greater than 0.');
    const baseArea = cz(l * w);
    const volume = cz((baseArea * h) / 3);
    const slantL = cz(Math.hypot(w / 2, h));
    const slantW = cz(Math.hypot(l / 2, h));
    const lateralArea = cz(l * slantL + w * slantW);
    const surfaceArea = cz(baseArea + lateralArea);
    return { length: l, width: w, height: h, baseArea, volume, slantL, slantW, lateralArea, surfaceArea };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Base area        : ' + fmt(r.baseArea, 6),
      'Volume (⅓Bh)     : ' + fmt(r.volume, 6),
      'Slant heights    : ' + fmt(r.slantL, 6) + ', ' + fmt(r.slantW, 6),
      'Lateral area     : ' + fmt(r.lateralArea, 6),
      'Total surface SA : ' + fmt(r.surfaceArea, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "6, 6, 4",
      modes: ["Right Pyramid"],
      code: true,
      placeholder: "Enter \"baseLen, baseWid, height\" (or \"baseSide, height\" for square)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
