(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["density-mass-vol"] = factory();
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

  function calculate(input, mode = 'Solve Density (mass kg, vol m³)') {
    const t = checkStr(input, 'Enter "mass_kg, volume_m3" (e.g., 7850, 1).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 positive values for the selected ρ = m/V mode.');
    let density, mass, volume;
    if (mode === 'Solve Mass (density kg/m³, vol m³)') {
      if (a < 0 || b < 0) throw new Error('Density and volume must be >= 0.');
      density = a; volume = b; mass = cz(density * volume);
    } else if (mode === 'Solve Volume (mass kg, density kg/m³)') {
      if (a < 0 || b <= 0) throw new Error('Mass must be >= 0 and density > 0.');
      mass = a; density = b; volume = cz(mass / density);
    } else {
      if (a < 0 || b <= 0) throw new Error('Mass must be >= 0 and volume > 0.');
      mass = a; volume = b; density = cz(mass / volume);
    }
    return { mode, density, densityGCm3: cz(density / 1000), specificGravity: cz(density / 1000), mass, volume, volumeLiters: cz(volume * 1000) };
  }
  function format(input, mode = 'Solve Density (mass kg, vol m³)') {
    const r = calculate(input, mode);
    return [
      'Density (ρ)      : ' + fmt(r.density, 6) + ' kg/m³ (' + fmt(r.densityGCm3, 6) + ' g/cm³)',
      'Specific gravity : ' + fmt(r.specificGravity, 6) + ' (vs water)',
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Volume (V)       : ' + fmt(r.volume, 6) + ' m³ (' + fmt(r.volumeLiters, 4) + ' L)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "7850, 1",
      modes: ["Solve Density (mass kg, vol m³)","Solve Mass (density kg/m³, vol m³)","Solve Volume (mass kg, density kg/m³)"],
      code: true,
      placeholder: "Enter \"mass_kg, volume_m3\" (e.g., 7850, 1)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
