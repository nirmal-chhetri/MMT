(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["resonant-lc-freq"] = factory();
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

  function calculate(input, mode = 'L (µH) & C (pF)') {
    const t = checkStr(input, 'Enter "L, C" (e.g., 10, 100).');
    const [lIn, cIn] = parseNums(t, 2, 2, 'Enter 2 positive values: "inductance, capacitance".');
    if (lIn <= 0 || cIn <= 0) throw new Error('Inductance and capacitance must be > 0.');
    const L = mode.includes('mH') ? lIn * 1e-3 : lIn * 1e-6;
    const C = mode.includes('µF') ? cIn * 1e-6 : cIn * 1e-12;
    const freqHz = cz(1 / (2 * Math.PI * Math.sqrt(L * C)));
    const impedanceOhm = cz(Math.sqrt(L / C));
    return { mode, freqHz, freqKhz: cz(freqHz / 1e3), freqMhz: cz(freqHz / 1e6), impedanceOhm };
  }
  function format(input, mode = 'L (µH) & C (pF)') {
    const r = calculate(input, mode);
    return [
      'Resonant freq    : ' + fmt(r.freqHz, 4) + ' Hz (' + fmt(r.freqMhz, 6) + ' MHz)',
      'In kHz           : ' + fmt(r.freqKhz, 4) + ' kHz',
      'Char. impedance  : ' + fmt(r.impedanceOhm, 4) + ' Ω (√(L/C))'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 100",
      modes: ["L (µH) & C (pF)","L (mH) & C (µF)"],
      code: true,
      placeholder: "Enter \"inductance, capacitance\" (e.g., 10, 100 for 10 µH & 100 pF)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
