(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["roof-pitch-calc"] = factory();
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

  function calculate(input, mode = 'From Rise & Run') {
    const t = checkStr(input, 'Enter "rise, run" (e.g., 4, 12).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive values.');
    if (a <= 0 || b <= 0) throw new Error('Both values must be greater than 0.');
    const rise = mode.startsWith('From Pitch') ? cz((a / 12) * b) : a;
    const run = b;
    const pitch12 = cz((rise / run) * 12);
    const slopePct = cz((rise / run) * 100);
    const angleDeg = cz((Math.atan2(rise, run) * 180) / Math.PI);
    const rafterLen = cz(Math.hypot(rise, run));
    return { mode, rise, run, pitch12, slopePct, angleDeg, rafterLen, areaMultiplier: cz(rafterLen / run) };
  }
  function format(input, mode = 'From Rise & Run') {
    const r = calculate(input, mode);
    return [
      'Roof pitch       : ' + fmt(r.pitch12, 2) + ' : 12 (' + fmt(r.slopePct, 2) + '% grade)',
      'Slope angle      : ' + fmt(r.angleDeg, 3) + '°',
      'Rafter length    : ' + fmt(r.rafterLen, 4) + ' (multiplier ' + fmt(r.areaMultiplier, 4) + '×)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "4, 12",
      modes: ["From Rise & Run","From Pitch X:12 & Run"],
      code: true,
      placeholder: "Enter \"rise, run\" (e.g., 4, 12 or 6, 15)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
