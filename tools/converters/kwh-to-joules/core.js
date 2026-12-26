(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["kwh-to-joules"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "kWh";
  const NON_NEGATIVE = false;
  const UNITS = [{"key":"kWh","label":"Kilowatt-hours","sym":"kWh","factor":3600000},{"key":"Wh","label":"Watt-hours","sym":"Wh","factor":3600},{"key":"J","label":"Joules (J)","sym":"J","factor":1,"digits":4},{"key":"kJ","label":"Kilojoules (kJ)","sym":"kJ","factor":1000},{"key":"MJ","label":"Megajoules (MJ)","sym":"MJ","factor":1000000},{"key":"kcal","label":"Kilocalories","sym":"kcal","factor":4184},{"key":"BTU","label":"BTU (IT)","sym":"BTU","factor":1055.05585262}];
  const ALIASES = Object.assign(Object.create(null), {"kwh":"kWh","wh":"Wh","j":"J","kj":"kJ","mj":"MJ","kcal":"kcal","btu":"BTU"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Kilowatt-hours (kWh)":"kWh","Joules (J)":"J","Megajoules (MJ)":"MJ","Watt-hours (Wh)":"Wh"});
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

  function convert(input, mode = "Auto (kWh default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter an energy value (e.g., 1 kWh or 3600 kJ).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid energy with optional unit: kWh, Wh, J, kJ, MJ, kcal, or BTU.");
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

  function format(input, mode = "Auto (kWh default)") {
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
      sample: "1 kWh",
      modes: ["Auto (kWh default)","Kilowatt-hours (kWh)","Joules (J)","Megajoules (MJ)","Watt-hours (Wh)"],
      code: true,
      placeholder: "Enter energy (e.g., 1 kWh, 3.6 MJ, or 500 Wh)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
