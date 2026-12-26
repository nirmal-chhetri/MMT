(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cups-to-ml"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "usCup";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"usCup","label":"US cups","sym":"US cup","factor":236.5882365},{"key":"mCup","label":"Metric cups (250mL)","sym":"metric cup","factor":250},{"key":"mL","label":"Milliliters (mL)","sym":"mL","factor":1,"digits":4},{"key":"L","label":"Liters (L)","sym":"L","factor":1000},{"key":"floz","label":"US fluid ounces","sym":"fl oz","factor":29.5735295625,"digits":4},{"key":"tbsp","label":"US tablespoons","sym":"tbsp","factor":14.78676478125,"digits":4},{"key":"tsp","label":"US teaspoons","sym":"tsp","factor":4.92892159375,"digits":4}];
  const ALIASES = Object.assign(Object.create(null), {"cup":"usCup","cups":"usCup","c":"usCup","us cup":"usCup","metric cup":"mCup","ml":"mL","l":"L","fl oz":"floz","floz":"floz","tbsp":"tbsp","tsp":"tsp"});
  const MODE_UNIT = Object.assign(Object.create(null), {"US Cups":"usCup","Metric Cups (250 mL)":"mCup","Milliliters (mL)":"mL","Fluid Ounces (fl oz)":"floz"});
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

  function convert(input, mode = "Auto (US cup default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a cooking volume (e.g., 2 cups or 250 mL).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid volume with optional unit: cup, metric cup, mL, L, fl oz, tbsp, or tsp.");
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

  function format(input, mode = "Auto (US cup default)") {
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
      sample: "2 cups",
      modes: ["Auto (US cup default)","US Cups","Metric Cups (250 mL)","Milliliters (mL)","Fluid Ounces (fl oz)"],
      code: true,
      placeholder: "Enter volume (e.g., 2 cups, 250 ml, or 8 fl oz)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
