(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gallons-to-liters"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "usGal";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"usGal","label":"US gallons","sym":"US gal","factor":3.785411784},{"key":"ukGal","label":"UK imperial gal","sym":"UK gal","factor":4.54609},{"key":"L","label":"Liters (L)","sym":"L","factor":1},{"key":"mL","label":"Milliliters (mL)","sym":"mL","factor":0.001,"digits":4},{"key":"qt","label":"US quarts","sym":"qt","factor":0.946352946},{"key":"pt","label":"US pints","sym":"pt","factor":0.473176473},{"key":"floz","label":"US fluid ounces","sym":"fl oz","factor":0.0295735295625,"digits":4}];
  const ALIASES = Object.assign(Object.create(null), {"gal":"usGal","gallon":"usGal","gallons":"usGal","us gal":"usGal","uk gal":"ukGal","imp gal":"ukGal","l":"L","liter":"L","liters":"L","ml":"mL","qt":"qt","quart":"qt","pt":"pt","pint":"pt","fl oz":"floz","floz":"floz"});
  const MODE_UNIT = Object.assign(Object.create(null), {"US Gallons":"usGal","UK Imperial Gallons":"ukGal","Liters (L)":"L","Quarts (US qt)":"qt"});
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

  function convert(input, mode = "Auto (US gal default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a volume value (e.g., 5 gal or 10 L).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid volume with optional unit: gal, uk gal, L, mL, qt, pt, or fl oz.");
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

  function format(input, mode = "Auto (US gal default)") {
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
      sample: "5 gal",
      modes: ["Auto (US gal default)","US Gallons","UK Imperial Gallons","Liters (L)","Quarts (US qt)"],
      code: true,
      placeholder: "Enter volume (e.g., 5 gal, 5 uk gal, 10 L, or 4 qt)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
