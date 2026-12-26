(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["kinetic-energy"] = factory();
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

  function calculate(input, mode = 'Solve KE (mass kg, velocity m/s)') {
    const t = checkStr(input, 'Enter "mass_kg, velocity_m_s" (e.g., 10, 5).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected kinetic energy mode.');
    let mass, velocity, ke;
    if (mode === 'Solve Velocity (KE J, mass kg)') {
      if (a < 0 || b <= 0) throw new Error('KE must be >= 0 and mass > 0.');
      ke = a; mass = b; velocity = cz(Math.sqrt((2 * ke) / mass));
    } else if (mode === 'Solve Mass (KE J, velocity m/s)') {
      if (a < 0 || b === 0) throw new Error('KE must be >= 0 and velocity must be non-zero.');
      ke = a; velocity = Math.abs(b); mass = cz((2 * ke) / (velocity * velocity));
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; velocity = b; ke = cz(0.5 * mass * velocity * velocity);
    }
    return { mode, mass, velocity, ke, keKj: cz(ke / 1000), momentum: cz(mass * velocity) };
  }
  function format(input, mode = 'Solve KE (mass kg, velocity m/s)') {
    const r = calculate(input, mode);
    return [
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Velocity (v)     : ' + fmt(r.velocity, 6) + ' m/s',
      'Kinetic energy   : ' + fmt(r.ke, 6) + ' J (' + fmt(r.keKj, 6) + ' kJ)',
      'Momentum (p=mv)  : ' + fmt(r.momentum, 6) + ' kg·m/s'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 5",
      modes: ["Solve KE (mass kg, velocity m/s)","Solve Velocity (KE J, mass kg)","Solve Mass (KE J, velocity m/s)"],
      code: true,
      placeholder: "Enter \"mass_kg, velocity_m_s\" (e.g., 10, 5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
