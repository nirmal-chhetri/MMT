(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["concrete-volume"] = factory();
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

  function calculate(input, mode = 'Imperial (length ft, width ft, thickness in)') {
    const t = checkStr(input, 'Enter "length, width, thickness" (e.g., 12, 10, 4 for 12×10 ft × 4 in).');
    const [len, wid, thick] = parseNums(t, 3, 3, 'Enter 3 positive values: "length, width, thickness".');
    if (len <= 0 || wid <= 0 || thick <= 0) throw new Error('Dimensions must be greater than 0.');
    let cuFt, cuM;
    if (mode.startsWith('Metric')) {
      cuM = cz(len * wid * (thick / 100));
      cuFt = cz(cuM / 0.028316846592);
    } else {
      cuFt = cz(len * wid * (thick / 12));
      cuM = cz(cuFt * 0.028316846592);
    }
    const cuYd = cz(cuFt / 27);
    const bags80 = Math.ceil(cuFt / 0.6);
    const bags60 = Math.ceil(cuFt / 0.45);
    const bags80Waste = Math.ceil((cuFt * 1.1) / 0.6);
    return { mode, cubicFeet: cuFt, cubicYards: cuYd, cubicMeters: cuM, bags80lb: bags80, bags60lb: bags60, bags80lbWith10Pct: bags80Waste };
  }
  function format(input, mode = 'Imperial (length ft, width ft, thickness in)') {
    const r = calculate(input, mode);
    return [
      'Volume (cu yd)   : ' + fmt(r.cubicYards, 4) + ' yd³',
      'Volume (cu ft)   : ' + fmt(r.cubicFeet, 4) + ' ft³',
      'Volume (cu m)    : ' + fmt(r.cubicMeters, 4) + ' m³',
      '80 lb bags       : ' + r.bags80lb + ' bags (+10% waste: ' + r.bags80lbWith10Pct + ')',
      '60 lb bags       : ' + r.bags60lb + ' bags'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "12, 10, 4",
      modes: ["Imperial (length ft, width ft, thickness in)","Metric (length m, width m, thickness cm)"],
      code: true,
      placeholder: "Enter \"length_ft, width_ft, thickness_in\" (e.g., 12, 10, 4)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
