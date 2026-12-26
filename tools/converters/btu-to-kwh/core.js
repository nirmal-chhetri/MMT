(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["btu-to-kwh"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "BTU";
  const NON_NEGATIVE = false;
  const UNITS = [{"key":"BTU","label":"BTU (IT)","sym":"BTU","factor":1055.05585262},{"key":"kWh","label":"Kilowatt-hours (kWh)","sym":"kWh","factor":3600000},{"key":"J","label":"Joules (J)","sym":"J","factor":1},{"key":"Wh","label":"Watt-hours (Wh)","sym":"Wh","factor":3600}];
  const ALIASES = Object.assign(Object.create(null), {"btu":"BTU","kwh":"kWh","j":"J","joule":"J","joules":"J","wh":"Wh"});
  const MODE_UNIT = Object.assign(Object.create(null), {"BTU → kWh":"BTU","kWh → BTU":"kWh"});
  const BY_KEY = Object.create(null);
  for (const u of UNITS) BY_KEY[u.key] = u;
  const encoder = new TextEncoder();

  function cz(n) { return Object.is(n, -0) || n === 0 ? 0 : n; }
  function fmt(n) {
    const c = cz(n);
    if (c === 0) return '0';
    if (Math.abs(c) >= 1e12 || (Math.abs(c) > 0 && Math.abs(c) < 1e-6)) return Number(c.toPrecision(8)).toExponential();
    return String(cz(Number(c.toFixed(6))));
  }

  function convert(input, mode = "Auto (BTU default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., 10000 BTU).');
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (BTU, kWh, J, Wh).');
    const val = Number(m[1]);
    if (!Number.isFinite(val)) throw new Error('Enter a finite number.');
    if (NON_NEGATIVE && val < 0) throw new Error('Value cannot be negative.');

    const raw = m[2].trim();
    let unitKey;
    if (raw) {
      unitKey = ALIASES[raw] || ALIASES[raw.toLowerCase()];
      if (!unitKey) throw new Error('Unknown unit "' + raw + '".');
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

  function format(input, mode = "Auto (BTU default)") {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key]) + ' ' + u.sym).join('\n');
  }

  return {
    MAX_INPUT_BYTES, UNITS, convert, format,
    panelConfig: {
      sample: "10000 BTU",
      modes: ["Auto (BTU default)","BTU → kWh","kWh → BTU"],
      code: true,
      placeholder: 'Enter value (e.g., 10000 BTU)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
