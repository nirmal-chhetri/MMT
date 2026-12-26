(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["unix-to-utc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function unixToUtc(input, mode = 'Seconds') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(s)) throw new Error('Enter a numeric Unix timestamp (e.g., 1700000000).');
    const n = Number(s);
    const ms = mode === 'Milliseconds' ? Math.round(n) : Math.round(n * 1000);
    if (!Number.isFinite(ms) || Math.abs(ms) > 8.64e15) throw new Error('Timestamp falls outside JS Date range (±8.64e15 ms).');
    const d = new Date(ms);
    return { unixSeconds: Math.floor(ms / 1000), unixMs: ms, isoUtc: d.toISOString(), rfc2822: d.toUTCString(), dateOnly: d.toISOString().slice(0, 10) };
  }
  function run(input, mode = 'Seconds') {
    const r = unixToUtc(input, mode);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`ISO-8601 UTC : ${r.isoUtc}`, `RFC 2822/HTTP: ${r.rfc2822}`, `Unix seconds : ${r.unixSeconds}`, `Unix ms      : ${r.unixMs}`].join('\n');
  }
  return { MAX_INPUT_BYTES, unixToUtc, run, panelConfig: {
    sample: '1700000000', modes: ['Seconds', 'Milliseconds', 'JSON'], code: true,
    placeholder: 'Unix timestamp (e.g., 1700000000 or 0)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
