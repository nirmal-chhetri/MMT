(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["unix-ms-to-iso"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function unixMsToIso(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!/^[+-]?\d+$/.test(s)) throw new Error('Enter an integer Unix epoch in milliseconds (e.g., 1700000000123).');
    const ms = Number(s);
    if (!Number.isSafeInteger(ms) || Math.abs(ms) > 8.64e15) throw new Error('Milliseconds value is outside valid JS Date range.');
    const d = new Date(ms);
    return { unixMs: ms, unixSeconds: Math.trunc(ms / 1000), subsecondMs: Math.abs(ms % 1000), isoUtc: d.toISOString(), rfc2822: d.toUTCString() };
  }
  function run(input, mode = 'ISO-8601') {
    const r = unixMsToIso(input);
    if (mode === 'ISO string only') return r.isoUtc;
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`ISO-8601 UTC: ${r.isoUtc}`, `RFC 2822 UTC: ${r.rfc2822}`, `Unix seconds: ${r.unixSeconds} (.${String(r.subsecondMs).padStart(3,'0')}s)`].join('\n');
  }
  return { MAX_INPUT_BYTES, unixMsToIso, run, panelConfig: {
    sample: '1700000000123', modes: ['ISO-8601', 'ISO string only', 'JSON'], code: true,
    placeholder: 'Unix epoch in milliseconds (e.g., 1700000000123)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
