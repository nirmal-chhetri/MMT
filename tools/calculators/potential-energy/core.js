(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["potential-energy"] = factory();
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

  function calculate(input, mode = 'Solve PE (mass kg, height m, g?)') {
    const t = checkStr(input, 'Enter "mass_kg, height_m" (optional 3rd: g), e.g., 10, 5.');
    const [a, b, g = 9.80665] = parseNums(t, 2, 3, 'Enter 2 or 3 values (optional 3rd: gravity g in m/s²).');
    if (g <= 0) throw new Error('Gravity g must be greater than 0.');
    let mass, height, pe;
    if (mode === 'Solve Height (PE J, mass kg, g?)') {
      if (b <= 0) throw new Error('Mass must be greater than 0.');
      pe = a; mass = b; height = cz(pe / (mass * g));
    } else if (mode === 'Solve Mass (PE J, height m, g?)') {
      if (b === 0) throw new Error('Height cannot be 0.');
      pe = a; height = b; mass = cz(pe / (height * g));
      if (mass < 0) throw new Error('Computed mass cannot be negative (check PE/height signs).');
    } else {
      if (a < 0) throw new Error('Mass cannot be negative.');
      mass = a; height = b; pe = cz(mass * g * height);
    }
    return { mode, mass, height, g, pe, peKj: cz(pe / 1000) };
  }
  function format(input, mode = 'Solve PE (mass kg, height m, g?)') {
    const r = calculate(input, mode);
    return [
      'Mass (m)         : ' + fmt(r.mass, 6) + ' kg',
      'Height (h)       : ' + fmt(r.height, 6) + ' m',
      'Gravity (g)      : ' + fmt(r.g, 5) + ' m/s²',
      'Potential energy : ' + fmt(r.pe, 6) + ' J (' + fmt(r.peKj, 6) + ' kJ)'
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES, calculate, format,
    panelConfig: {
      sample: "10, 5",
      modes: ["Solve PE (mass kg, height m, g?)","Solve Height (PE J, mass kg, g?)","Solve Mass (PE J, height m, g?)"],
      code: true,
      placeholder: "Enter \"mass_kg, height_m\" (optional 3rd: g m/s², default 9.80665)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
