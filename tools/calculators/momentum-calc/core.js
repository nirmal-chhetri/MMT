(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["momentum-calc"] = factory();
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

  function calculate(input, mode = 'Momentum (mass kg, velocity m/s)') {
    const t = checkStr(input, 'Enter "mass_kg, velocity_m_s" (e.g., 5, 12).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected momentum/impulse mode.');
    if (mode === 'Impulse (force N, duration s)') {
      if (b < 0) throw new Error('Duration cannot be negative.');
      const impulse = cz(a * b);
      return { mode, force: a, duration: b, impulse };
    }
    let mass, velocity, momentum;
    if (mode === 'Velocity (momentum, mass kg)') {
      if (b <= 0) throw new Error('Mass must be greater than 0.');
      momentum = a; mass = b; velocity = cz(momentum / mass);
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; velocity = b; momentum = cz(mass * velocity);
    }
    return { mode, mass, velocity, momentum, ke: cz(0.5 * mass * velocity * velocity) };
  }
  function format(input, mode = 'Momentum (mass kg, velocity m/s)') {
    const r = calculate(input, mode);
    if (mode === 'Impulse (force N, duration s)') {
      return [
        'Force (F)        : ' + fmt(r.force, 6) + ' N',
        'Duration (Δt)    : ' + fmt(r.duration, 6) + ' s',
        'Impulse (J=FΔt)  : ' + fmt(r.impulse, 6) + ' N·s (kg·m/s)'
      ].join('\n');
    }
    return [
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Velocity (v)     : ' + fmt(r.velocity, 6) + ' m/s',
      'Momentum (p)     : ' + fmt(r.momentum, 6) + ' kg·m/s',
      'Kinetic energy   : ' + fmt(r.ke, 6) + ' J'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "5, 12",
      modes: ["Momentum (mass kg, velocity m/s)","Velocity (momentum, mass kg)","Impulse (force N, duration s)"],
      code: true,
      placeholder: "Enter \"mass_kg, velocity_m_s\" (e.g., 5, 12)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
