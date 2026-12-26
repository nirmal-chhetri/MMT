(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["flow-rate"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "lpm";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"lpm","label":"Liters/minute","sym":"L/min","factor":0.016666666666666666},{"key":"lps","label":"Liters/second","sym":"L/s","factor":1},{"key":"m3h","label":"Cubic meters/hr","sym":"m³/h","factor":0.2777777777777778},{"key":"m3s","label":"Cubic meters/sec","sym":"m³/s","factor":1000},{"key":"gpm","label":"US gallons/min","sym":"GPM","factor":0.06309019639999999},{"key":"cfm","label":"Cubic feet/min","sym":"CFM","factor":0.47194744320000004}];
  const ALIASES = Object.assign(Object.create(null), {"l/min":"lpm","lpm":"lpm","l/s":"lps","lps":"lps","m3/h":"m3h","m³/h":"m3h","m3/s":"m3s","m³/s":"m3s","gpm":"gpm","gal/min":"gpm","cfm":"cfm","ft3/min":"cfm"});
  const MODE_UNIT = Object.assign(Object.create(null), {"L/min":"lpm","L/s":"lps","m³/h":"m3h","US GPM":"gpm","CFM":"cfm"});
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

  function convert(input, mode = "Auto (L/min default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a flow rate (e.g., 10 L/min or 5 gpm).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid flow rate with optional unit: L/min, L/s, m3/h, m3/s, gpm, or cfm.");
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

  function format(input, mode = "Auto (L/min default)") {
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
      sample: "10 L/min",
      modes: ["Auto (L/min default)","L/min","L/s","m³/h","US GPM","CFM"],
      code: true,
      placeholder: "Enter flow rate (e.g., 10 L/min, 5 gpm, or 20 cfm)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
