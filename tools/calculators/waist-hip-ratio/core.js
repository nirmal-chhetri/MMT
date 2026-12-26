(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["waist-hip-ratio"] = factory();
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

  function calculate(input, mode = 'Male Thresholds (WHO 0.90)') {
    const t = checkStr(input, 'Enter "waist, hip" in matching units (e.g., 34, 40).');
    const [waist, hip] = parseNums(t, 2, 2, 'Enter 2 positive values: "waist, hip".');
    if (waist <= 0 || hip <= 0) throw new Error('Waist and hip measurements must be > 0.');
    const whr = cz(waist / hip);
    const female = mode.startsWith('Female');
    const risk = female
      ? (whr < 0.80 ? 'Low risk' : whr <= 0.85 ? 'Moderate risk' : 'High risk (> 0.85 WHO)')
      : (whr < 0.90 ? 'Low risk' : whr <= 0.95 ? 'Moderate risk' : 'High risk (> 0.95)');
    return { mode, waist, hip, whr, risk };
  }
  function format(input, mode = 'Male Thresholds (WHO 0.90)') {
    const r = calculate(input, mode);
    return ['Waist / Hip      : ' + fmt(r.waist, 2) + ' / ' + fmt(r.hip, 2), 'WHR              : ' + fmt(r.whr, 4), 'WHO risk band    : ' + r.risk].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "34, 40",
      modes: ["Male Thresholds (WHO 0.90)","Female Thresholds (WHO 0.85)"],
      code: true,
      placeholder: "Enter \"waist, hip\" in same units (e.g., 34, 40 in or 86, 102 cm)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
