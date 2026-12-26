(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["doppler-shift"] = factory();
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

  function calculate(input, mode = 'Source Approaching (+vs)') {
    const t = checkStr(input, 'Enter "sourceFreq_Hz, sourceSpeed_m_s" (optional: observerSpeed, waveSpeed).');
    const [f0, vs, vo = 0, c = 343] = parseNums(t, 2, 4, 'Enter 2 to 4 values: "f0_Hz, sourceSpeed, observerSpeed, waveSpeed".');
    if (f0 <= 0 || c <= 0 || vs < 0) throw new Error('Frequency and wave speed must be > 0 and source speed >= 0.');
    const approaching = mode.startsWith('Source Approaching');
    const denom = approaching ? c - vs : c + vs;
    if (denom <= 0) throw new Error('Source speed must be below wave speed (' + c + ' m/s) for subsonic Doppler.');
    const fObs = cz(f0 * ((c + vo) / denom));
    return { mode, f0, vs, vo, waveSpeed: c, observedFreqHz: fObs, shiftHz: cz(fObs - f0), shiftPct: cz(((fObs - f0) / f0) * 100) };
  }
  function format(input, mode = 'Source Approaching (+vs)') {
    const r = calculate(input, mode);
    return [
      'Emitted freq     : ' + fmt(r.f0, 4) + ' Hz',
      'Observed freq    : ' + fmt(r.observedFreqHz, 4) + ' Hz',
      'Doppler shift    : ' + (r.shiftHz >= 0 ? '+' : '') + fmt(r.shiftHz, 4) + ' Hz (' + fmt(r.shiftPct, 3) + '%)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "440, 30, 0",
      modes: ["Source Approaching (+vs)","Source Receding (−vs)"],
      code: true,
      placeholder: "Enter \"sourceFreq_Hz, sourceSpeed_m_s\" (optional: observerSpeed, soundSpeed=343)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
