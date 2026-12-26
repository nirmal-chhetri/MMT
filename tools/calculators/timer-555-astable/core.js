(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["timer-555-astable"] = factory();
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
    const t = checkStr(input, 'Enter "R1_ohm, R2_ohm, C_uF" (e.g., 1000, 10000, 10).');
    const [r1, r2, cUf] = parseNums(t, 3, 3, 'Enter 3 positive values: "R1_ohm, R2_ohm, C_uF".');
    if (r1 <= 0 || r2 <= 0 || cUf <= 0) throw new Error('R1, R2, and C must all be greater than 0.');
    const c = cUf * 1e-6;
    const tHigh = cz(Math.LN2 * (r1 + r2) * c);
    const tLow = cz(Math.LN2 * r2 * c);
    const periodS = cz(tHigh + tLow);
    const freqHz = cz(1 / periodS);
    const dutyPct = cz((tHigh / periodS) * 100);
    return { r1, r2, cUf, freqHz, periodS, tHighS: tHigh, tLowS: tLow, dutyPct };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz',
      'Period (T)       : ' + fmt(r.periodS * 1000, 4) + ' ms',
      'High / Low time  : ' + fmt(r.tHighS * 1000, 4) + ' ms / ' + fmt(r.tLowS * 1000, 4) + ' ms',
      'Duty cycle       : ' + fmt(r.dutyPct, 3) + '%'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1000, 10000, 10",
      modes: ["R1 (Ω), R2 (Ω), C (µF)"],
      code: true,
      placeholder: "Enter \"R1_ohm, R2_ohm, C_uF\" (e.g., 1000, 10000, 10)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
