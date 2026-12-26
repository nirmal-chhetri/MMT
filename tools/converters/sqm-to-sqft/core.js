(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sqm-to-sqft"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "m2";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"m2","label":"Square meters","sym":"m²","factor":1},{"key":"ft2","label":"Square feet","sym":"ft²","factor":0.09290304},{"key":"yd2","label":"Square yards","sym":"yd²","factor":0.83612736},{"key":"in2","label":"Square inches","sym":"in²","factor":0.00064516,"digits":4},{"key":"ha","label":"Hectares (ha)","sym":"ha","factor":10000},{"key":"acre","label":"Acres","sym":"acres","factor":4046.8564224}];
  const ALIASES = Object.assign(Object.create(null), {"m2":"m2","m²":"m2","sqm":"m2","ft2":"ft2","ft²":"ft2","sqft":"ft2","yd2":"yd2","yd²":"yd2","sqyd":"yd2","in2":"in2","in²":"in2","ha":"ha","acre":"acre","acres":"acre"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Square meters (m²)":"m2","Square feet (ft²)":"ft2","Square yards (yd²)":"yd2"});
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

  function convert(input, mode = "Auto (m² default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter an area (e.g., 100 m2 or 1200 sqft).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid area with optional unit: m2, ft2, yd2, in2, ha, or acre.");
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

  function format(input, mode = "Auto (m² default)") {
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
      sample: "100 m2",
      modes: ["Auto (m² default)","Square meters (m²)","Square feet (ft²)","Square yards (yd²)"],
      code: true,
      placeholder: "Enter area (e.g., 100 m2, 1200 sqft, or 50 yd2)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
