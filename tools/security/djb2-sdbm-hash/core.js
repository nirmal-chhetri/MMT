(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["djb2-sdbm-hash"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function computeDjb2Sdbm(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let djb2 = 5381, djb2Xor = 5381, sdbm = 0;
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      djb2 = (((djb2 << 5) + djb2) + b) >>> 0;
      djb2Xor = (Math.imul(djb2Xor, 33) ^ b) >>> 0;
      sdbm = (b + (sdbm << 6) + (sdbm << 16) - sdbm) >>> 0;
    }
    const hx = n => n.toString(16).padStart(8, '0');
    return { djb2Hex: hx(djb2), djb2Dec: djb2, djb2XorHex: hx(djb2Xor), sdbmHex: hx(sdbm), sdbmDec: sdbm };
  }
  function run(input, mode = 'Summary') {
    const r = computeDjb2Sdbm(input);
    return mode === 'JSON' ? JSON.stringify(r, null, 2) : [`DJB2 (add): 0x${r.djb2Hex} (${r.djb2Dec})`, `DJB2 (xor): 0x${r.djb2XorHex}`, `SDBM      : 0x${r.sdbmHex} (${r.sdbmDec})`].join('\n');
  }
  return { MAX_INPUT_BYTES, computeDjb2Sdbm, run, panelConfig: { sample: 'hello', modes: ['Summary', 'JSON'], code: true, placeholder: 'Enter text to hash with DJB2 & SDBM…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
