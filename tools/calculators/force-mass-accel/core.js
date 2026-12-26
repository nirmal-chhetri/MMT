(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["force-mass-accel"] = factory();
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

  function calculate(input, mode = 'Solve Force (mass kg, accel m/s²)') {
    const t = checkStr(input, 'Enter "mass_kg, accel_m_s2" (e.g., 12, 3.5).');
    const [a, b] = parseNums(t, 2, 2, 'Enter 2 values for the selected F = ma mode.');
    let force, mass, accel;
    if (mode === 'Solve Accel (force N, mass kg)') {
      if (b <= 0) throw new Error('Mass must be greater than 0.');
      force = a; mass = b; accel = cz(force / mass);
    } else if (mode === 'Solve Mass (force N, accel m/s²)') {
      if (b === 0) throw new Error('Acceleration cannot be 0.');
      force = a; accel = b; mass = cz(force / accel);
      if (mass < 0) throw new Error('Computed mass cannot be negative (force and acceleration must share sign).');
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; accel = b; force = cz(mass * accel);
    }
    return { mode, force, forceLbf: cz(force / 4.4482216152605), mass, accel, gForce: cz(accel / 9.80665) };
  }
  function format(input, mode = 'Solve Force (mass kg, accel m/s²)') {
    const r = calculate(input, mode);
    return [
      'Force (F)        : ' + fmt(r.force, 6) + ' N (' + fmt(r.forceLbf, 4) + ' lbf)',
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Acceleration (a) : ' + fmt(r.accel, 6) + ' m/s² (' + fmt(r.gForce, 4) + ' g)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "12, 3.5",
      modes: ["Solve Force (mass kg, accel m/s²)","Solve Accel (force N, mass kg)","Solve Mass (force N, accel m/s²)"],
      code: true,
      placeholder: "Enter \"mass_kg, accel_m_s2\" (e.g., 12, 3.5)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
