(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["watts-to-hp"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "W";
  const NON_NEGATIVE = false;
  const UNITS = [{"key":"W","label":"Watts (W)","sym":"W","factor":1,"digits":4},{"key":"kW","label":"Kilowatts (kW)","sym":"kW","factor":1000},{"key":"MW","label":"Megawatts (MW)","sym":"MW","factor":1000000},{"key":"hp","label":"Mechanical HP","sym":"hp","factor":745.6998715822702},{"key":"ps","label":"Metric HP (PS)","sym":"PS","factor":735.49875},{"key":"btuh","label":"BTU / hour","sym":"BTU/h","factor":0.2930710701722222,"digits":4}];
  const ALIASES = Object.assign(Object.create(null), {"w":"W","watt":"W","watts":"W","kw":"kW","mw":"MW","hp":"hp","bhp":"hp","ps":"ps","cv":"ps","btu/h":"btuh","btuh":"btuh"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Watts (W)":"W","Kilowatts (kW)":"kW","Horsepower (hp)":"hp","Metric HP (PS)":"ps"});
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

  function convert(input, mode = "Auto (W default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a power value (e.g., 1000 W or 150 hp).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid power with optional unit: W, kW, MW, hp, PS, or BTU/h.");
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

  function format(input, mode = "Auto (W default)") {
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
      sample: "1000 W",
      modes: ["Auto (W default)","Watts (W)","Kilowatts (kW)","Horsepower (hp)","Metric HP (PS)"],
      code: true,
      placeholder: "Enter power (e.g., 1000 W, 150 hp, or 2.5 kW)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
