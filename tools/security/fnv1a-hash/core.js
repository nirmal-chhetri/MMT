(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["fnv1a-hash"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const M64 = 0xffffffffffffffffn;
  function computeFnv1a(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let h32 = 0x811c9dc5, h64 = 0xcbf29ce484222325n;
    for (let i = 0; i < bytes.length; i++) {
      const b = bytes[i];
      h32 = Math.imul(h32 ^ b, 0x01000193) >>> 0;
      h64 = ((h64 ^ BigInt(b)) * 0x100000001b3n) & M64;
    }
    return { fnv1a32Hex: h32.toString(16).padStart(8, '0'), fnv1a32Dec: h32, fnv1a64Hex: h64.toString(16).padStart(16, '0'), fnv1a64Dec: h64.toString(10) };
  }
  function run(input, mode = 'Both') {
    const r = computeFnv1a(input);
    if (mode === '32-bit hex') return r.fnv1a32Hex;
    if (mode === '64-bit hex') return r.fnv1a64Hex;
    return [`FNV-1a 32-bit: 0x${r.fnv1a32Hex} (dec: ${r.fnv1a32Dec})`, `FNV-1a 64-bit: 0x${r.fnv1a64Hex} (dec: ${r.fnv1a64Dec})`].join('\n');
  }
  return { MAX_INPUT_BYTES, computeFnv1a, run, panelConfig: { sample: 'foobar', modes: ['Both', '32-bit hex', '64-bit hex'], code: true, placeholder: 'Enter text to hash with FNV-1a…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
