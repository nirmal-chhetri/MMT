(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["floz-to-cups"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "floz";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"floz","label":"US fluid oz","sym":"fl oz","factor":0.0295735295625},{"key":"cup","label":"US cups","sym":"cup","factor":0.2365882365},{"key":"mL","label":"Milliliters (mL)","sym":"mL","factor":0.001},{"key":"pt","label":"US pints (pt)","sym":"pt","factor":0.473176473},{"key":"tbsp","label":"US tablespoons","sym":"tbsp","factor":0.01478676478125}];
  const ALIASES = Object.assign(Object.create(null), {"floz":"floz","fl oz":"floz","oz":"floz","cup":"cup","cups":"cup","c":"cup","ml":"mL","milliliter":"mL","milliliters":"mL","pt":"pt","pint":"pt","pints":"pt","tbsp":"tbsp","tbs":"tbsp","tablespoon":"tbsp","tablespoons":"tbsp"});
  const MODE_UNIT = Object.assign(Object.create(null), {"fl oz → cup":"floz","cup → fl oz":"cup"});
  const BY_KEY = Object.create(null);
  for (const u of UNITS) BY_KEY[u.key] = u;
  const encoder = new TextEncoder();

  function cz(n) {
    return Object.is(n, -0) || n === 0 ? 0 : n;
  }

  function fmt(n) {
    const c = cz(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) {
      return Number(c.toPrecision(8)).toExponential();
    }
    return String(cz(Number(c.toFixed(6))));
  }

  function convert(input, mode = "Auto (fl oz default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., 16 fl oz).');
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9µ²³Å ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (fl oz, cup, mL, pt, tbsp).');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (NON_NEGATIVE && val < 0) throw new Error('Value cannot be negative.');

    const suf = m[2].trim().toLowerCase();
    let unitKey;
    if (suf) {
      unitKey = ALIASES[suf];
      if (!unitKey) throw new Error('Unknown unit "' + m[2].trim() + '".');
    } else {
      unitKey = MODE_UNIT[mode] || DEFAULT_UNIT;
    }

    const base = cz(val * BY_KEY[unitKey].factor);
    if (!Number.isFinite(base)) throw new Error('Value is too large to convert.');

    const values = Object.create(null);
    for (const u of UNITS) {
      const out = cz(base / u.factor);
      if (!Number.isFinite(out)) throw new Error('Value is too large to convert.');
      values[u.key] = out;
    }
    return { fromUnit: unitKey, base, values };
  }

  function format(input, mode = "Auto (fl oz default)") {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key]) + ' ' + u.sym).join('\n');
  }

  return {
    MAX_INPUT_BYTES, UNITS, convert, format,
    panelConfig: {
      sample: "16 fl oz",
      modes: ["Auto (fl oz default)","fl oz → cup","cup → fl oz"],
      code: true,
      placeholder: 'Enter value (e.g., 16 fl oz)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
