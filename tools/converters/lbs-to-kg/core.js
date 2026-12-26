(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["lbs-to-kg"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "lb";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"lb","label":"Pounds (lb)","sym":"lb","factor":0.45359237},{"key":"kg","label":"Kilograms (kg)","sym":"kg","factor":1},{"key":"g","label":"Grams (g)","sym":"g","factor":0.001,"digits":4},{"key":"oz","label":"Ounces (oz)","sym":"oz","factor":0.028349523125,"digits":4},{"key":"st","label":"Stone (st)","sym":"st","factor":6.35029318}];
  const ALIASES = Object.assign(Object.create(null), {"lb":"lb","lbs":"lb","pound":"lb","pounds":"lb","kg":"kg","kgs":"kg","g":"g","gram":"g","grams":"g","oz":"oz","st":"st","stone":"st"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Pounds (lb)":"lb","Kilograms (kg)":"kg","Ounces (oz)":"oz","Stone (st)":"st"});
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

  function convert(input, mode = "Auto (lb default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a weight value (e.g., 150 lb or 70 kg).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid weight with optional unit: lb, kg, g, oz, or st.");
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

  function format(input, mode = "Auto (lb default)") {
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
      sample: "150 lb",
      modes: ["Auto (lb default)","Pounds (lb)","Kilograms (kg)","Ounces (oz)","Stone (st)"],
      code: true,
      placeholder: "Enter weight (e.g., 150, 150 lb, 70 kg, or 16 oz)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
