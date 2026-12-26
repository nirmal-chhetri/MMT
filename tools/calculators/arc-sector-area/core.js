(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["arc-sector-area"] = factory();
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

  function calculate(input, mode = 'Angle in Degrees (radius, deg)') {
    const t = checkStr(input, 'Enter "radius, centralAngle" (e.g., 10, 90).');
    const [r, angle] = parseNums(t, 2, 2, 'Enter 2 positive values: "radius, angle".');
    if (r <= 0 || angle <= 0) throw new Error('Radius and central angle must be greater than 0.');
    const rad = mode.includes('Radians') ? angle : (angle * Math.PI) / 180;
    const deg = mode.includes('Radians') ? (angle * 180) / Math.PI : angle;
    if (deg > 360) throw new Error('Central angle cannot exceed 360° (2π rad).');
    const arcLength = cz(r * rad);
    const sectorArea = cz(0.5 * r * r * rad);
    const chordLength = cz(2 * r * Math.sin(rad / 2));
    const segmentArea = cz(sectorArea - 0.5 * r * r * Math.sin(rad));
    return { mode, radius: r, angleDeg: cz(deg), angleRad: cz(rad), arcLength, sectorArea, chordLength, segmentArea };
  }
  function format(input, mode = 'Angle in Degrees (radius, deg)') {
    const r = calculate(input, mode);
    return [
      'Radius / Angle   : r = ' + fmt(r.radius, 4) + ', θ = ' + fmt(r.angleDeg, 4) + '° (' + fmt(r.angleRad, 6) + ' rad)',
      'Arc length (rθ)  : ' + fmt(r.arcLength, 6),
      'Sector area      : ' + fmt(r.sectorArea, 6),
      'Chord length     : ' + fmt(r.chordLength, 6),
      'Segment area     : ' + fmt(r.segmentArea, 6)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 90",
      modes: ["Angle in Degrees (radius, deg)","Angle in Radians (radius, rad)"],
      code: true,
      placeholder: "Enter \"radius, centralAngle\" (e.g., 10, 90)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
