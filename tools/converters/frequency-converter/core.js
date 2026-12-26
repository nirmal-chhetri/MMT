(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["frequency-converter"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "Hz";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"Hz","label":"Hertz (Hz)","sym":"Hz","factor":1},{"key":"kHz","label":"Kilohertz (kHz)","sym":"kHz","factor":1000},{"key":"MHz","label":"Megahertz (MHz)","sym":"MHz","factor":1000000},{"key":"GHz","label":"Gigahertz (GHz)","sym":"GHz","factor":1000000000},{"key":"rpm","label":"Revolutions/min","sym":"RPM","factor":0.016666666666666666,"digits":4},{"key":"rads","label":"Radians/second","sym":"rad/s","factor":0.15915494309189535}];
  const ALIASES = Object.assign(Object.create(null), {"hz":"Hz","khz":"kHz","mhz":"MHz","ghz":"GHz","rpm":"rpm","rad/s":"rads","rads":"rads"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Hertz (Hz)":"Hz","Kilohertz (kHz)":"kHz","Megahertz (MHz)":"MHz","Gigahertz (GHz)":"GHz","RPM":"rpm"});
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

  function convert(input, mode = "Auto (Hz default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a frequency (e.g., 60 Hz, 2.4 GHz, or 3600 rpm).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid frequency with optional unit: Hz, kHz, MHz, GHz, rpm, or rad/s.");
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

  function format(input, mode = "Auto (Hz default)") {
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
      sample: "60 Hz",
      modes: ["Auto (Hz default)","Hertz (Hz)","Kilohertz (kHz)","Megahertz (MHz)","Gigahertz (GHz)","RPM"],
      code: true,
      placeholder: "Enter frequency (e.g., 60 Hz, 2.4 GHz, or 3600 rpm)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
