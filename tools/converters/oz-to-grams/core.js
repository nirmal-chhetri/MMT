(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["oz-to-grams"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "oz";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"oz","label":"Ounces (oz)","sym":"oz","factor":28.349523125},{"key":"g","label":"Grams (g)","sym":"g","factor":1,"digits":4},{"key":"mg","label":"Milligrams (mg)","sym":"mg","factor":0.001,"digits":4},{"key":"kg","label":"Kilograms (kg)","sym":"kg","factor":1000},{"key":"lb","label":"Pounds (lb)","sym":"lb","factor":453.59237},{"key":"ozt","label":"Troy ounces (ozt)","sym":"ozt","factor":31.1034768}];
  const ALIASES = Object.assign(Object.create(null), {"oz":"oz","ounce":"oz","ounces":"oz","ozt":"ozt","troy":"ozt","g":"g","gram":"g","grams":"g","mg":"mg","kg":"kg","lb":"lb","lbs":"lb"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Ounces (oz)":"oz","Troy Ounces (ozt)":"ozt","Grams (g)":"g","Pounds (lb)":"lb"});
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

  function convert(input, mode = "Auto (oz default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a weight value (e.g., 8 oz or 100 g).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid weight with optional unit: oz, ozt, g, mg, kg, or lb.");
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

  function format(input, mode = "Auto (oz default)") {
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
      sample: "8 oz",
      modes: ["Auto (oz default)","Ounces (oz)","Troy Ounces (ozt)","Grams (g)","Pounds (lb)"],
      code: true,
      placeholder: "Enter weight (e.g., 8 oz, 1 ozt, 100 g, or 1 lb)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
