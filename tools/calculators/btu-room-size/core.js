(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["btu-room-size"] = factory();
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

  function calculate(input, mode = 'Standard Room (20 BTU/ft²)') {
    const t = checkStr(input, 'Enter "length_ft, width_ft" (optional 3rd: ceilingHeight_ft), e.g., 15, 20, 8.');
    const [len, wid, ceiling = 8] = parseNums(t, 2, 3, 'Enter 2 or 3 positive values: "length_ft, width_ft" (optional ceilingHeight_ft).');
    if (len <= 0 || wid <= 0 || ceiling <= 0) throw new Error('Room dimensions and ceiling height must be greater than 0.');
    const areaSqft = cz(len * wid);
    const volumeCuft = cz(areaSqft * ceiling);
    const mult = mode.includes('+10%') ? 1.1 : mode.includes('-10%') ? 0.9 : 1.0;
    const btu = cz(areaSqft * 20 * (ceiling / 8) * mult);
    const tons = cz(btu / 12000);
    const kw = cz(btu / 3412.142);
    return { mode, areaSqft, volumeCuft, ceilingHeightFt: ceiling, btuPerHour: btu, tons, kw };
  }
  function format(input, mode = 'Standard Room (20 BTU/ft²)') {
    const r = calculate(input, mode);
    return [
      'Room area / vol  : ' + fmt(r.areaSqft, 2) + ' ft² (' + fmt(r.volumeCuft, 2) + ' ft³ @ ' + fmt(r.ceilingHeightFt, 1) + ' ft)',
      'Estimated load   : ' + fmt(r.btuPerHour, 0) + ' BTU/h',
      'Cooling tonnage  : ' + fmt(r.tons, 3) + ' tons',
      'Thermal power    : ' + fmt(r.kw, 3) + ' kW'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "15, 20, 8",
      modes: ["Standard Room (20 BTU/ft²)","Sunny / Kitchen (+10%)","Shaded Room (-10%)"],
      code: true,
      placeholder: "Enter \"length_ft, width_ft\" (optional 3rd: ceilingHeight_ft, default 8)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
