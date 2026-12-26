(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["wire-gauge-awg"] = factory();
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

  const SPECIAL = { '0000': -3, '4/0': -3, '000': -2, '3/0': -2, '00': -1, '2/0': -1, '0': 0, '1/0': 0 };
  const RHO_CU = 1.7241e-8;
  function calculate(input) {
    const t = checkStr(input, 'Enter an AWG gauge from 0000 (-3) to 40 (e.g., 14).').replace(/awg/i, '').trim();
    let n;
    if (t in SPECIAL) n = SPECIAL[t];
    else {
      if (!/^[+-]?\d+$/.test(t)) throw new Error('Enter an integer AWG gauge (0000..40 or -3..40).');
      n = cz(Number(t));
    }
    if (!Number.isInteger(n) || n < -3 || n > 40) throw new Error('AWG gauge must be between 0000 (-3) and 40.');
    const label = n < 0 ? (1 - n) + '/0 AWG' : (n === 0 ? '1/0 AWG' : n + ' AWG');
    const diameterMm = cz(0.127 * Math.pow(92, (36 - n) / 39));
    const diameterIn = cz(diameterMm / 25.4);
    const areaMm2 = cz((Math.PI / 4) * diameterMm * diameterMm);
    const kcmil = cz(Math.pow(diameterIn * 1000, 2) / 1000);
    const ohmPerKm = cz((RHO_CU / (areaMm2 * 1e-6)) * 1000);
    const ohmPerKft = cz(ohmPerKm * 0.3048);
    return { awg: n, label, diameterMm, diameterIn, areaMm2, kcmil, ohmPerKm, ohmPerKft };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Gauge            : ' + r.label,
      'Diameter         : ' + fmt(r.diameterMm, 4) + ' mm (' + fmt(r.diameterIn, 4) + ' in)',
      'Cross-section    : ' + fmt(r.areaMm2, 4) + ' mm² (' + fmt(r.kcmil, 4) + ' kcmil)',
      'Copper R (20 °C) : ' + fmt(r.ohmPerKm, 4) + ' Ω/km (' + fmt(r.ohmPerKft, 4) + ' Ω/1000ft)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "14",
      modes: ["AWG Specifications"],
      code: true,
      placeholder: "Enter AWG gauge (0000 / 4/0 through 40, e.g., 14 or 12 AWG)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
