(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["magnetic-flux"] = factory();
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
    const t = checkStr(input, 'Enter "field_T, area_m2" (optional 3rd: angle_deg), e.g., 0.5, 0.04, 30.');
    const [B, A, deg = 0] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "field_T, area_m2" (optional angle_deg).');
    if (A < 0) throw new Error('Area cannot be negative.');
    const cosA = Math.abs(Math.cos((deg * Math.PI) / 180)) < 1e-12 ? 0 : Math.cos((deg * Math.PI) / 180);
    const fluxWb = cz(B * A * cosA);
    return { fieldT: B, areaM2: A, angleDeg: deg, fluxWb, fluxMwb: cz(fluxWb * 1e3), fluxMaxwells: cz(fluxWb * 1e8) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Flux (Φ)         : ' + fmt(r.fluxWb, 6) + ' Wb (' + fmt(r.fluxMwb, 4) + ' mWb)',
      'In Maxwells      : ' + fmt(r.fluxMaxwells, 4) + ' Mx',
      'Angle (θ)        : ' + fmt(r.angleDeg, 2) + '°'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "0.5, 0.04, 30",
      modes: ["Magnetic Flux"],
      code: true,
      placeholder: "Enter \"field_T, area_m2\" (optional 3rd: angle_deg, default 0)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
