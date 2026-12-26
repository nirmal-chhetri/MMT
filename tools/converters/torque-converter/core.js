(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["torque-converter"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "Nm";
  const NON_NEGATIVE = false;
  const UNITS = [{"key":"Nm","label":"Newton-meters","sym":"N·m","factor":1},{"key":"lbft","label":"Pound-feet","sym":"lb·ft","factor":1.3558179483314003},{"key":"lbin","label":"Pound-inches","sym":"lb·in","factor":0.1129848290276167},{"key":"kgfm","label":"Kilogram-force·m","sym":"kgf·m","factor":9.80665},{"key":"kgfcm","label":"Kilogram-force·cm","sym":"kgf·cm","factor":0.0980665,"digits":4}];
  const ALIASES = Object.assign(Object.create(null), {"nm":"Nm","n-m":"Nm","n·m":"Nm","lbft":"lbft","lb-ft":"lbft","ft-lb":"lbft","ftlb":"lbft","lb·ft":"lbft","lbin":"lbin","lb-in":"lbin","in-lb":"lbin","inlb":"lbin","lb·in":"lbin","kgfm":"kgfm","kgf-m":"kgfm","kgf·m":"kgfm","kgfcm":"kgfcm","kgf-cm":"kgfcm"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Newton-meters (N·m)":"Nm","Pound-feet (lb·ft)":"lbft","Pound-inches (lb·in)":"lbin","kgf·m":"kgfm"});
  const UNIT_BY_KEY = Object.create(null);
  for (const u of UNITS) UNIT_BY_KEY[u.key] = u;
  const encoder = new TextEncoder();

  function cleanZero(n) {
    return Object.is(n, -0) || n === 0 ? 0 : n;
  }

  function fmt(n, digits = 6) {
    const c = cleanZero(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cleanZero(Number(c.toFixed(digits))));
  }

  function convert(input, mode = "Auto (N·m default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a torque value (e.g., 100 Nm or 75 lb-ft).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid torque with optional unit: Nm, lb-ft, lb-in, kgf-m, or kgf-cm.");
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (NON_NEGATIVE && val < 0) throw new Error('Value cannot be negative.');

    const rawSuffix = m[2].trim();
    let unitKey;
    if (rawSuffix) {
      unitKey = ALIASES[rawSuffix] || ALIASES[rawSuffix.toLowerCase()];
      if (!unitKey) throw new Error('Unknown unit "' + rawSuffix + '".');
    } else {
      unitKey = MODE_UNIT[mode] || DEFAULT_UNIT;
    }

    const base = cleanZero(val * UNIT_BY_KEY[unitKey].factor);
    if (!Number.isFinite(base)) throw new Error('Value is too large to convert.');

    const values = Object.create(null);
    for (const u of UNITS) {
      const out = cleanZero(base / u.factor);
      if (!Number.isFinite(out)) throw new Error('Value is too large to convert.');
      values[u.key] = out;
    }
    return { fromUnit: unitKey, base, values };
  }

  function format(input, mode = "Auto (N·m default)") {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key], u.digits ?? 6) + ' ' + u.sym).join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    UNITS,
    convert,
    format,
    panelConfig: {
      sample: "100 Nm",
      modes: ["Auto (N·m default)","Newton-meters (N·m)","Pound-feet (lb·ft)","Pound-inches (lb·in)","kgf·m"],
      code: true,
      placeholder: "Enter torque (e.g., 100 Nm, 75 lb-ft, or 120 lb-in)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
