(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["torus-volume"] = factory();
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
    const t = checkStr(input, 'Enter "majorRadius_R, minorRadius_r" (e.g., 10, 3).');
    const [R, r] = parseNums(t, 2, 2, 'Enter 2 positive radii: "majorRadius_R, minorRadius_r".');
    if (R <= 0 || r <= 0) throw new Error('Both radii must be greater than 0.');
    if (R < r) throw new Error('Major radius R must be >= minor radius r for a standard ring torus.');
    const volume = cz(2 * Math.PI * Math.PI * R * r * r);
    const surfaceArea = cz(4 * Math.PI * Math.PI * R * r);
    return { majorRadius: R, minorRadius: r, volume, surfaceArea, outerDiameter: cz(2 * (R + r)), innerDiameter: cz(2 * (R - r)) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Radii (R, r)     : R = ' + fmt(r.majorRadius, 4) + ', r = ' + fmt(r.minorRadius, 4),
      'Volume (2π²Rr²)  : ' + fmt(r.volume, 6),
      'Surface (4π²Rr)  : ' + fmt(r.surfaceArea, 6),
      'Outer / Inner Ø  : ' + fmt(r.outerDiameter, 4) + ' / ' + fmt(r.innerDiameter, 4)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 3",
      modes: ["Torus Metrics"],
      code: true,
      placeholder: "Enter \"majorRadius_R, minorRadius_r\" (R >= r > 0, e.g., 10, 3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
