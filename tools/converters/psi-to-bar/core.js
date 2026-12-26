(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["psi-to-bar"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "psi";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"psi","label":"PSI","sym":"psi","factor":6894.757293168361},{"key":"bar","label":"Bar","sym":"bar","factor":100000},{"key":"kpa","label":"Kilopascals (kPa)","sym":"kPa","factor":1000},{"key":"pa","label":"Pascals (Pa)","sym":"Pa","factor":1,"digits":4},{"key":"atm","label":"Atmospheres (atm)","sym":"atm","factor":101325},{"key":"mmhg","label":"mmHg (Torr)","sym":"mmHg","factor":133.32236842105263,"digits":4}];
  const ALIASES = Object.assign(Object.create(null), {"psi":"psi","bar":"bar","bars":"bar","kpa":"kpa","pa":"pa","atm":"atm","mmhg":"mmhg","torr":"mmhg"});
  const MODE_UNIT = Object.assign(Object.create(null), {"PSI":"psi","Bar":"bar","Kilopascals (kPa)":"kpa","Atmospheres (atm)":"atm"});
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

  function convert(input, mode = "Auto (PSI default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a pressure (e.g., 32 psi or 2.2 bar).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid pressure with optional unit: psi, bar, kPa, Pa, atm, or mmHg.");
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

  function format(input, mode = "Auto (PSI default)") {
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
      sample: "32 psi",
      modes: ["Auto (PSI default)","PSI","Bar","Kilopascals (kPa)","Atmospheres (atm)"],
      code: true,
      placeholder: "Enter pressure (e.g., 32 psi, 2.2 bar, or 220 kPa)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
