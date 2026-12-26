(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mmhg-to-kpa"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "mmHg";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"mmHg","label":"mmHg","sym":"mmHg","factor":133.32236842105263},{"key":"kPa","label":"Kilopascals (kPa)","sym":"kPa","factor":1000},{"key":"atm","label":"Atmospheres (atm)","sym":"atm","factor":101325},{"key":"psi","label":"PSI","sym":"psi","factor":6894.757293168361}];
  const ALIASES = Object.assign(Object.create(null), {"mmhg":"mmHg","kpa":"kPa","atm":"atm","psi":"psi"});
  const MODE_UNIT = Object.assign(Object.create(null), {"mmHg → kPa":"mmHg","kPa → mmHg":"kPa"});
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

  function convert(input, mode = "Auto (mmHg default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Enter a value (e.g., 760 mmHg).');
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error('Enter a valid number with optional unit (mmHg, kPa, atm, psi).');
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

  function format(input, mode = "Auto (mmHg default)") {
    const r = convert(input, mode);
    const pad = UNITS.reduce((a, u) => Math.max(a, u.label.length), 14) + 2;
    return UNITS.map(u => u.label.padEnd(pad) + ': ' + fmt(r.values[u.key]) + ' ' + u.sym).join('\n');
  }

  return {
    MAX_INPUT_BYTES, UNITS, convert, format,
    panelConfig: {
      sample: "760 mmHg",
      modes: ["Auto (mmHg default)","mmHg → kPa","kPa → mmHg"],
      code: true,
      placeholder: 'Enter value (e.g., 760 mmHg)…',
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
