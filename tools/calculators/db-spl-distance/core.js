(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["db-spl-distance"] = factory();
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

  function calculate(input, mode = 'Point Source (−20 log10(d2/d1))') {
    const t = checkStr(input, 'Enter "spl1_dB, dist1, dist2" (e.g., 95, 1, 10).');
    const [spl1, d1, d2] = parseNums(t, 3, 3, 'Enter 3 values: "spl1_dB, dist1, dist2".');
    if (d1 <= 0 || d2 <= 0) throw new Error('Distances d1 and d2 must be greater than 0.');
    const coeff = mode.startsWith('Line') ? 10 : 20;
    const deltaDb = cz(-coeff * Math.log10(d2 / d1));
    const spl2 = cz(spl1 + deltaDb);
    return { mode, spl1, d1, d2, deltaDb, spl2 };
  }
  function format(input, mode = 'Point Source (−20 log10(d2/d1))') {
    const r = calculate(input, mode);
    return [
      'Initial level    : ' + fmt(r.spl1, 2) + ' dB SPL @ ' + fmt(r.d1, 3),
      'Attenuation      : ' + (r.deltaDb >= 0 ? '+' : '') + fmt(r.deltaDb, 3) + ' dB',
      'Level at d2      : ' + fmt(r.spl2, 3) + ' dB SPL @ ' + fmt(r.d2, 3)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "95, 1, 10",
      modes: ["Point Source (−20 log10(d2/d1))","Line Source (−10 log10(d2/d1))"],
      code: true,
      placeholder: "Enter \"spl1_dB, dist1, dist2\" (e.g., 95, 1, 10)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
