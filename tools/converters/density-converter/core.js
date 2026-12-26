(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["density-converter"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "kgm3";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"kgm3","label":"kg / m³","sym":"kg/m³","factor":1,"digits":4},{"key":"gcm3","label":"g / cm³ (g/mL)","sym":"g/cm³","factor":1000},{"key":"kgL","label":"kg / L","sym":"kg/L","factor":1000},{"key":"lbft3","label":"lb / ft³","sym":"lb/ft³","factor":16.018463373960138},{"key":"lbin3","label":"lb / in³","sym":"lb/in³","factor":27679.904710203125},{"key":"lbgal","label":"lb / US gal","sym":"lb/gal","factor":119.82642731689663}];
  const ALIASES = Object.assign(Object.create(null), {"kg/m3":"kgm3","kg/m³":"kgm3","g/cm3":"gcm3","g/cm³":"gcm3","g/ml":"gcm3","kg/l":"kgL","lb/ft3":"lbft3","lb/ft³":"lbft3","lb/in3":"lbin3","lb/in³":"lbin3","lb/gal":"lbgal"});
  const MODE_UNIT = Object.assign(Object.create(null), {"kg/m³":"kgm3","g/cm³ (g/mL)":"gcm3","lb/ft³":"lbft3","lb/in³":"lbin3"});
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

  function convert(input, mode = "Auto (kg/m³ default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a density (e.g., 1000 kg/m3 or 1 g/cm3).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid density with optional unit: kg/m3, g/cm3, kg/L, lb/ft3, lb/in3, or lb/gal.");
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

  function format(input, mode = "Auto (kg/m³ default)") {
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
      sample: "1000 kg/m3",
      modes: ["Auto (kg/m³ default)","kg/m³","g/cm³ (g/mL)","lb/ft³","lb/in³"],
      code: true,
      placeholder: "Enter density (e.g., 1000 kg/m3, 1 g/cm3, or 62.4 lb/ft3)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
