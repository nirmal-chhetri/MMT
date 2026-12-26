(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["aquarium-volume"] = factory();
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

  function calculate(input, mode = 'Inches (L, W, H)') {
    const t = checkStr(input, 'Enter "length, width, height" (e.g., 36, 18, 16).');
    const [l, w, h] = parseNums(t, 3, 3, 'Enter 3 positive tank dimensions: "length, width, height".');
    if (l <= 0 || w <= 0 || h <= 0) throw new Error('All dimensions must be greater than 0.');
    const liters = mode.startsWith('Centimeters') ? cz((l * w * h) / 1000) : cz((l * w * h) * 0.016387064);
    const usGallons = cz(liters / 3.785411784);
    return { mode, usGallons, liters, waterWeightKg: liters, waterWeightLb: cz(liters * 2.20462262185) };
  }
  function format(input, mode = 'Inches (L, W, H)') {
    const r = calculate(input, mode);
    return [
      'Volume (US gal)  : ' + fmt(r.usGallons, 2) + ' US gal',
      'Volume (liters)  : ' + fmt(r.liters, 2) + ' L',
      'Water weight     : ' + fmt(r.waterWeightLb, 1) + ' lb (' + fmt(r.waterWeightKg, 1) + ' kg)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "36, 18, 16",
      modes: ["Inches (L, W, H)","Centimeters (L, W, H)"],
      code: true,
      placeholder: "Enter \"length, width, height\" (e.g., 36, 18, 16 inches)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
