(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["objectid-decode"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function decodeObjectId(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const hex = input.trim().replace(/^ObjectId\(["']?|["']?\)$/gi, '').toLowerCase();
    if (!/^[0-9a-f]{24}$/.test(hex)) throw new Error('MongoDB ObjectId must be exactly 24 hexadecimal characters.');
    const unixSec = parseInt(hex.slice(0, 8), 16) >>> 0;
    const randomHex = hex.slice(8, 18);
    const counter = parseInt(hex.slice(18, 24), 16);
    return { objectId: hex, unixSeconds: unixSec, isoUtc: new Date(unixSec * 1000).toISOString(), randomValueHex: randomHex, counter };
  }
  function run(input, mode = 'Inspect') {
    const r = decodeObjectId(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `ObjectId     : ${r.objectId}`,
      `Created UTC  : ${r.isoUtc}`,
      `Unix seconds : ${r.unixSeconds}`,
      `5-byte random: 0x${r.randomValueHex}`,
      `3-byte count : ${r.counter} (0x${r.counter.toString(16).padStart(6, '0')})`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, decodeObjectId, run, panelConfig: {
    sample: '507f1f77bcf86cd799439011', modes: ['Inspect', 'JSON'], code: true,
    placeholder: '24-hex ObjectId (e.g., 507f1f77bcf86cd799439011)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
