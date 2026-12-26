(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cycling-watts-wkg"] = factory();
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

  function calculate(input, mode = 'FTP Watts & Weight (kg)') {
    const t = checkStr(input, 'Enter "watts, weight_kg" (e.g., 260, 72).');
    const [watts, kg] = parseNums(t, 2, 2, 'Enter 2 positive values: "watts, weight_kg".');
    if (watts <= 0 || kg <= 0) throw new Error('Watts and rider weight must be > 0.');
    const ftp = mode.startsWith('20-min') ? cz(watts * 0.95) : watts;
    const wkg = cz(ftp / kg);
    const tier = wkg >= 5.0 ? 'Cat 1 / Pro' : wkg >= 4.2 ? 'Cat 2 / Strong racer' : wkg >= 3.5 ? 'Cat 3 / Competitive' : wkg >= 2.7 ? 'Active enthusiast' : 'Recreational';
    return { mode, ftp, weightKg: kg, wkg, tier, z2: [Math.round(ftp * 0.56), Math.round(ftp * 0.75)], z4: [Math.round(ftp * 0.91), Math.round(ftp * 1.05)] };
  }
  function format(input, mode = 'FTP Watts & Weight (kg)') {
    const r = calculate(input, mode);
    return [
      'Estimated FTP    : ' + fmt(r.ftp, 1) + ' W',
      'Power-to-weight  : ' + fmt(r.wkg, 3) + ' W/kg (' + r.tier + ')',
      'Z2 Endurance     : ' + r.z2[0] + ' – ' + r.z2[1] + ' W',
      'Z4 Threshold     : ' + r.z4[0] + ' – ' + r.z4[1] + ' W'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "260, 72",
      modes: ["FTP Watts & Weight (kg)","20-min Test Avg Watts & Weight (kg)"],
      code: true,
      placeholder: "Enter \"watts, riderWeight_kg\" (e.g., 260, 72)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
