(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["reynolds-number"] = factory();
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

  function calculate(input, mode = 'Dynamic Viscosity (ρ, v, D, μ)') {
    const t = checkStr(input, 'Enter "density, velocity, diameter, dynamicViscosity" (e.g., 1000, 1.5, 0.05, 0.001).');
    let re;
    if (mode.startsWith('Kinematic')) {
      const [v, d, nu] = parseNums(t, 3, 3, 'Enter 3 positive values: "velocity_m_s, diameter_m, kinematicVisc_m2_s".');
      if (v < 0 || d <= 0 || nu <= 0) throw new Error('Velocity must be >= 0 and diameter/viscosity > 0.');
      re = cz((v * d) / nu);
    } else {
      const [rho, v, d, mu] = parseNums(t, 4, 4, 'Enter 4 values: "density, velocity, diameter, dynamicViscosity".');
      if (rho <= 0 || v < 0 || d <= 0 || mu <= 0) throw new Error('Density, diameter, and viscosity must be > 0; velocity >= 0.');
      re = cz((rho * v * d) / mu);
    }
    const regime = re < 2300 ? 'Laminar (Re < 2,300)' : re <= 4000 ? 'Transitional (2,300–4,000)' : 'Turbulent (Re > 4,000)';
    return { mode, reynoldsNumber: re, regime };
  }
  function format(input, mode = 'Dynamic Viscosity (ρ, v, D, μ)') {
    const r = calculate(input, mode);
    return ['Reynolds number  : ' + fmt(r.reynoldsNumber, 2), 'Pipe flow regime : ' + r.regime].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "1000, 1.5, 0.05, 0.001",
      modes: ["Dynamic Viscosity (ρ, v, D, μ)","Kinematic Viscosity (v, D, ν)"],
      code: true,
      placeholder: "Enter \"density_kg_m3, velocity_m_s, diameter_m, viscosity_Pa_s\"…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
