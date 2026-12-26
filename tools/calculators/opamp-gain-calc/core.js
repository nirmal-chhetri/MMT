(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["opamp-gain-calc"] = factory();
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

  function calculate(input, mode = 'Non-Inverting (1 + Rf/Rin)') {
    const t = checkStr(input, 'Enter "Rf, Rin" (optional 3rd: Vin), e.g., 10000, 1000, 0.5.');
    const [rf, rin, vin = 1] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "Rf, Rin" (optional Vin).');
    if (rf < 0 || rin <= 0) throw new Error('Rf must be >= 0 and Rin > 0.');
    const inv = mode.startsWith('Inverting');
    const gain = inv ? cz(-(rf / rin)) : cz(1 + rf / rin);
    const gainDb = Math.abs(gain) > 0 ? cz(20 * Math.log10(Math.abs(gain))) : null;
    return { mode, rf, rin, vin, gain, gainDb, vout: cz(gain * vin) };
  }
  function format(input, mode = 'Non-Inverting (1 + Rf/Rin)') {
    const r = calculate(input, mode);
    return [
      'Voltage gain Av  : ' + fmt(r.gain, 6) + ' V/V',
      'Gain in dB       : ' + (r.gainDb === null ? '-∞ dB' : fmt(r.gainDb, 3) + ' dB'),
      'Output Vout      : ' + fmt(r.vout, 6) + ' V (for Vin = ' + fmt(r.vin, 4) + ' V)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10000, 1000, 0.5",
      modes: ["Non-Inverting (1 + Rf/Rin)","Inverting (-Rf/Rin)"],
      code: true,
      placeholder: "Enter \"Rf_ohm, Rin_ohm\" (optional 3rd: Vin_V), e.g., 10000, 1000, 0.5…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
