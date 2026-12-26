(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gravel-mulch-vol"] = factory();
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
    const t = checkStr(input, 'Enter "length_ft, width_ft, depth_in" (e.g., 20, 10, 3).');
    const [len, wid, depthIn] = parseNums(t, 3, 3, 'Enter 3 positive values: "length_ft, width_ft, depth_in".');
    if (len <= 0 || wid <= 0 || depthIn <= 0) throw new Error('Dimensions must be greater than 0.');
    const areaSqft = cz(len * wid), cuFt = cz(areaSqft * (depthIn / 12)), cuYd = cz(cuFt / 27);
    const cuM = cz(cuFt * 0.028316846592);
    return { areaSqft, cuFt, cuYd, cuM, bags2CuFt: Math.ceil(cuFt / 2), gravelTonsEst: cz(cuYd * 1.4) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Coverage area    : ' + fmt(r.areaSqft, 2) + ' ft²',
      'Volume           : ' + fmt(r.cuYd, 3) + ' yd³ (' + fmt(r.cuFt, 2) + ' ft³ / ' + fmt(r.cuM, 3) + ' m³)',
      '2 cu ft bags     : ' + r.bags2CuFt + ' bags',
      'Gravel weight    : ~' + fmt(r.gravelTonsEst, 2) + ' US tons (at 1.4 t/yd³)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "20, 10, 3",
      modes: ["Area (length ft, width ft, depth in)"],
      code: true,
      placeholder: "Enter \"length_ft, width_ft, depth_in\" (e.g., 20, 10, 3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
