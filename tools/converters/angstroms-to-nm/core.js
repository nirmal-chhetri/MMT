(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["angstroms-to-nm"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "ang";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"ang","label":"Ångströms (Å)","sym":"Å","factor":1e-10},{"key":"nm","label":"Nanometers (nm)","sym":"nm","factor":1e-9},{"key":"um","label":"Micrometers (µm)","sym":"µm","factor":0.000001},{"key":"m","label":"Meters (m)","sym":"m","factor":1}];
  const ALIASES = Object.assign(Object.create(null), {"a":"ang","å":"ang","angstrom":"ang","angstroms":"ang","nm":"nm","nanometer":"nm","nanometers":"nm","um":"um","µm":"um","micron":"um","microns":"um","micrometer":"um","micrometers":"um","m":"m","meter":"m","meters":"m","metre":"m","metres":"m"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Å → nm":"ang","nm → Å":"nm"});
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

  function convert(input, mode = "Auto (Å default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., 10 angstrom).');
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9µ²³Å ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (Å, nm, µm, m).');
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

  function format(input, mode = "Auto (Å default)") {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key]) + ' ' + u.sym).join('\n');
  }

  return {
    MAX_INPUT_BYTES, UNITS, convert, format,
    panelConfig: {
      sample: "10 angstrom",
      modes: ["Auto (Å default)","Å → nm","nm → Å"],
      code: true,
      placeholder: 'Enter value (e.g., 10 angstrom)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
