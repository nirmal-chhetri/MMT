(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["inductor-reactance"] = factory();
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

  function calculate(input, mode = 'Solve X_L in Ω (freq Hz, L mH)') {
    const t = checkStr(input, 'Enter "freq_Hz, inductance_mH" (e.g., 1000, 10).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive numbers for X_L = 2πfL.');
    if (a <= 0 || b <= 0) throw new Error('Both inputs must be greater than 0.');
    let freqHz, lMh, xlOhm;
    if (mode === 'Solve L in mH (freq Hz, X_L Ω)') {
      freqHz = a; xlOhm = b; lMh = cz((xlOhm / (2 * Math.PI * freqHz)) * 1000);
    } else if (mode === 'Solve Freq in Hz (X_L Ω, L mH)') {
      xlOhm = a; lMh = b; freqHz = cz(xlOhm / (2 * Math.PI * (lMh / 1000)));
    } else {
      freqHz = a; lMh = b; xlOhm = cz(2 * Math.PI * freqHz * (lMh / 1000));
    }
    return { mode, freqHz, inductanceMh: lMh, inductanceH: cz(lMh / 1000), reactanceOhm: xlOhm, omegaRadS: cz(2 * Math.PI * freqHz) };
  }
  function format(input, mode = 'Solve X_L in Ω (freq Hz, L mH)') {
    const r = calculate(input, mode);
    return [
      'Frequency (f)    : ' + fmt(r.freqHz, 6) + ' Hz (ω = ' + fmt(r.omegaRadS, 4) + ' rad/s)',
      'Inductance (L)   : ' + fmt(r.inductanceMh, 6) + ' mH (' + fmt(r.inductanceH, 6) + ' H)',
      'Reactance (X_L)  : ' + fmt(r.reactanceOhm, 6) + ' Ω'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1000, 10",
      modes: ["Solve X_L in Ω (freq Hz, L mH)","Solve L in mH (freq Hz, X_L Ω)","Solve Freq in Hz (X_L Ω, L mH)"],
      code: true,
      placeholder: "Enter \"freq_Hz, inductance_mH\" (e.g., 1000, 10)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
