(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["base64-size-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcBase64Size(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d+(?:\.\d+)?)\s*(b|bytes?|kb|kib|mb|mib|gb)?$/i.exec(input.trim());
    if (!m) throw new Error('Enter raw size (e.g., 1024, 50 KB, or 2 MB).');
    const mult = { b:1, byte:1, bytes:1, kb:1000, kib:1024, mb:1e6, mib:1048576, gb:1e9 }[(m[2]||'b').toLowerCase()];
    const raw = Math.round(Number(m[1]) * mult);
    if (!Number.isSafeInteger(raw) || raw < 0 || raw > 1e12) throw new Error('Size must be between 0 B and 1 TB.');
    const padded = Math.ceil(raw / 3) * 4;
    const unpadded = raw === 0 ? 0 : Math.ceil((raw * 4) / 3);
    const padChars = padded - unpadded;
    const overheadBytes = padded - raw;
    const overheadPct = raw > 0 ? Number(((overheadBytes / raw) * 100).toFixed(2)) : 0;
    return { rawBytes: raw, base64PaddedBytes: padded, base64UrlUnpaddedBytes: unpadded, padChars, overheadBytes, overheadPct };
  }
  function run(input, mode = 'Summary') {
    const r = calcBase64Size(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Raw binary size : ${r.rawBytes.toLocaleString()} B`, `Base64 (padded) : ${r.base64PaddedBytes.toLocaleString()} B (${r.padChars} '=' pad)`, `Base64URL       : ${r.base64UrlUnpaddedBytes.toLocaleString()} B`, `Overhead        : +${r.overheadBytes.toLocaleString()} B (+${r.overheadPct}%)`].join('\n');
  }
  return { MAX_INPUT_BYTES, calcBase64Size, run, panelConfig: { sample: '100 KB', modes: ['Summary', 'JSON'], code: true, placeholder: 'Raw byte size (e.g., 1024, 100 KB, 2 MiB)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
