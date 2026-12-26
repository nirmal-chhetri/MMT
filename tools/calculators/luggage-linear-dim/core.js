(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["luggage-linear-dim"] = factory();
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
    const t = checkStr(input, 'Enter "length, width, height" (e.g., 28, 19, 12).');
    const [l, w, h] = parseNums(t, 3, 3, 'Enter 3 positive dimensions: "length, width, height".');
    if (l <= 0 || w <= 0 || h <= 0) throw new Error('All dimensions must be greater than 0.');
    const linear = cz(l + w + h);
    const linearIn = mode.startsWith('Centimeters') ? cz(linear / 2.54) : linear;
    const linearCm = cz(linearIn * 2.54);
    const volumeLiters = mode.startsWith('Centimeters') ? cz((l * w * h) / 1000) : cz((l * w * h) * 0.016387064);
    return { mode, linearIn, linearCm, volumeLiters, fitsCarryOn45: linearIn <= 45, fitsChecked62: linearIn <= 62 };
  }
  function format(input, mode = 'Inches (L, W, H)') {
    const r = calculate(input, mode);
    return [
      'Linear total     : ' + fmt(r.linearIn, 2) + ' in (' + fmt(r.linearCm, 1) + ' cm)',
      'Est. volume      : ' + fmt(r.volumeLiters, 1) + ' L',
      'Carry-on (45 in) : ' + (r.fitsCarryOn45 ? 'PASS (<= 45 in)' : 'EXCEEDS 45 in'),
      'Checked (62 in)  : ' + (r.fitsChecked62 ? 'PASS (<= 62 in)' : 'OVERSIZE (> 62 in)')
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "28, 19, 12",
      modes: ["Inches (L, W, H)","Centimeters (L, W, H)"],
      code: true,
      placeholder: "Enter \"length, width, height\" (e.g., 28, 19, 12 inches)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
