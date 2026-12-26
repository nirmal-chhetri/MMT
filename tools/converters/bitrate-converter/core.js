(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bitrate-converter"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const DEFAULT_UNIT = "Mbps";
  const NON_NEGATIVE = true;
  const UNITS = [{"key":"bps","label":"Bits/second","sym":"bps","factor":1,"digits":2},{"key":"kbps","label":"Kilobits/sec","sym":"kbps","factor":1000,"digits":4},{"key":"Mbps","label":"Megabits/sec","sym":"Mbps","factor":1000000},{"key":"Gbps","label":"Gigabits/sec","sym":"Gbps","factor":1000000000},{"key":"Bps","label":"Bytes/sec","sym":"B/s","factor":8,"digits":4},{"key":"KBps","label":"Kilobytes/sec","sym":"KB/s","factor":8000,"digits":4},{"key":"MBps","label":"Megabytes/sec","sym":"MB/s","factor":8000000},{"key":"MiBps","label":"Mebibytes/sec","sym":"MiB/s","factor":8388608}];
  const ALIASES = Object.assign(Object.create(null), {"bps":"bps","kbps":"kbps","mbps":"Mbps","gbps":"Gbps","b/s":"Bps","kb/s":"KBps","mb/s":"MBps","mib/s":"MiBps","B/s":"Bps","KB/s":"KBps","MB/s":"MBps","MiB/s":"MiBps"});
  const MODE_UNIT = Object.assign(Object.create(null), {"Mbps":"Mbps","Gbps":"Gbps","kbps":"kbps","MB/s":"MBps","MiB/s":"MiBps"});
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

  function convert(input, mode = "Auto (Mbps default)") {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Input exceeds the 512 byte limit.');
    }
    const trimmed = input.trim();
    if (!trimmed) throw new Error("Enter a bitrate (e.g., 100 Mbps or 12.5 MB/s).");
    const clean = trimmed.replace(/,/g, '').replace(/\s+/g, ' ');
    const m = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)\s*([a-zA-Z0-9²³°·/\- ]*)$/.exec(clean);
    if (!m) throw new Error("Enter a valid bitrate with optional unit: bps, kbps, Mbps, Gbps, B/s, KB/s, MB/s, or MiB/s.");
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

  function format(input, mode = "Auto (Mbps default)") {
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
      sample: "100 Mbps",
      modes: ["Auto (Mbps default)","Mbps","Gbps","kbps","MB/s","MiB/s"],
      code: true,
      placeholder: "Enter bitrate (e.g., 100 Mbps, 1 Gbps, or 12.5 MB/s)…",
      limitText: 'Up to 512 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: format
    }
  };
}));
