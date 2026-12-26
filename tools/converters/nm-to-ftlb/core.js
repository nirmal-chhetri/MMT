(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["nm-to-ftlb"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "Nm";
  const NON_NEGATIVE = false;
  const UNITS = [{"key":"Nm","label":"Newton-meters (N·m)","sym":"N·m","factor":1},{"key":"ftlb","label":"Foot-pounds (ft·lb)","sym":"ft·lb","factor":1.3558179483314003},{"key":"inlb","label":"Inch-pounds (in·lb)","sym":"in·lb","factor":0.1129848290276167}];
  const ALIASES = Object.assign(Object.create(null), {"nm":"Nm","n-m":"Nm","n·m":"Nm","ftlb":"ftlb","ft-lb":"ftlb","lb-ft":"ftlb","lbft":"ftlb","inlb":"inlb","in-lb":"inlb","lb-in":"inlb","lbin":"inlb"});
  const MODE_UNIT = Object.assign(Object.create(null), {"N·m → ft·lb":"Nm","ft·lb → N·m":"ftlb"});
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

  function convert(input, mode = "Auto (N·m default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., 100 Nm).');
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (N·m, ft·lb, in·lb).');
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

  function format(input, mode = "Auto (N·m default)") {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key]) + ' ' + u.sym).join('\n');
  }

  return {
    MAX_INPUT_BYTES, UNITS, convert, format,
    panelConfig: {
      sample: "100 Nm",
      modes: ["Auto (N·m default)","N·m → ft·lb","ft·lb → N·m"],
      code: true,
      placeholder: 'Enter value (e.g., 100 Nm)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
