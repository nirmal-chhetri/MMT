(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["three-phase-power"] = factory();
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
    const t = checkStr(input, 'Enter "lineVoltage_V, lineCurrent_A" (optional 3rd: PF), e.g., 400, 25, 0.85.');
    const [vL, iL, pf = 0.85] = parseNums(t, 2, 3, 'Enter 2 or 3 values: "lineVoltage_V, lineCurrent_A, powerFactor".');
    if (vL < 0 || iL < 0 || pf < 0 || pf > 1) throw new Error('Voltage/current must be >= 0 and power factor in [0, 1].');
    const apparentVa = cz(Math.sqrt(3) * vL * iL);
    const realW = cz(apparentVa * pf);
    const sinPhi = Math.sqrt(Math.max(0, 1 - pf * pf));
    const reactiveVar = cz(apparentVa * sinPhi);
    return { vL, iL, pf, realW, realKw: cz(realW / 1000), apparentVa, apparentKva: cz(apparentVa / 1000), reactiveVar, reactiveKvar: cz(reactiveVar / 1000) };
  }
  function format(input) {
    const r = calculate(input);
    return [
      'Real power (P)   : ' + fmt(r.realKw, 4) + ' kW (' + fmt(r.realW, 2) + ' W)',
      'Apparent (S)     : ' + fmt(r.apparentKva, 4) + ' kVA',
      'Reactive (Q)     : ' + fmt(r.reactiveKvar, 4) + ' kVAR',
      'Power factor     : ' + fmt(r.pf, 4)
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "400, 25, 0.85",
      modes: ["Line-to-Line Voltage (V_L, I_L, PF)"],
      code: true,
      placeholder: "Enter \"lineVoltage_V, lineCurrent_A\" (optional 3rd: powerFactor 0–1, default 0.85)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
