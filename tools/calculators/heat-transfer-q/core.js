(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["heat-transfer-q"] = factory();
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

  const CP = { 'Water (c=4184 J/kg·K)': 4184, 'Aluminum (c=897)': 897, 'Iron/Steel (c=449)': 449 };
  function calculate(input, mode = 'Custom c (mass kg, c J/kg·K, ΔT)') {
    const t = checkStr(input, 'Enter "mass_kg, c, deltaT" (or "mass_kg, deltaT" for preset), e.g., 2, 4184, 25.');
    const nums = parseNums(t, 2, 3, 'Enter 2 values ("mass, ΔT" with preset) or 3 values ("mass, c, ΔT").');
    let mass, c, dT;
    if (nums.length === 3) [mass, c, dT] = nums;
    else { if (!(mode in CP)) throw new Error('Enter 3 values ("mass, c, ΔT") in Custom mode.'); [mass, dT] = nums; c = CP[mode]; }
    if (mass < 0 || c <= 0) throw new Error('Mass must be >= 0 and specific heat c > 0.');
    const qJ = cz(mass * c * dT);
    return { mode, mass, c, deltaT: dT, joules: qJ, kj: cz(qJ / 1000), kcal: cz(qJ / 4184), btu: cz(qJ / 1055.05585262) };
  }
  function format(input, mode = 'Custom c (mass kg, c J/kg·K, ΔT)') {
    const r = calculate(input, mode);
    return [
      'Heat energy (Q)  : ' + fmt(r.kj, 4) + ' kJ (' + fmt(r.joules, 2) + ' J)',
      'In kilocalories  : ' + fmt(r.kcal, 4) + ' kcal',
      'In BTU           : ' + fmt(r.btu, 4) + ' BTU'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "2, 4184, 25",
      modes: ["Custom c (mass kg, c J/kg·K, ΔT)","Water (c=4184 J/kg·K)","Aluminum (c=897)","Iron/Steel (c=449)"],
      code: true,
      placeholder: "Enter \"mass_kg, specificHeat_c, deltaT_C\" (e.g., 2, 4184, 25)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
