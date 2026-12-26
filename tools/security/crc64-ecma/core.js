(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["crc64-ecma"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
  const M64 = 0xffffffffffffffffn;
  const T_ECMA = Array.from({ length: 256 }, (_, i) => {
    let c = BigInt(i) << 56n;
    for (let b = 0; b < 8; b++) c = (c & 0x8000000000000000n) ? (((c << 1n) & M64) ^ 0x42f0e1eba9ea3693n) : ((c << 1n) & M64);
    return c;
  });
  const T_XZ = Array.from({ length: 256 }, (_, i) => {
    let c = BigInt(i);
    for (let b = 0; b < 8; b++) c = (c & 1n) ? ((c >> 1n) ^ 0xc96c5795d7870f42n) : (c >> 1n);
    return c;
  });
  function computeCrc64(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    let ecma = 0n, xz = M64;
    for (let i = 0; i < bytes.length; i++) {
      const b = BigInt(bytes[i]);
      ecma = (((ecma << 8n) & M64) ^ T_ECMA[Number(((ecma >> 56n) ^ b) & 0xffn)]);
      xz = ((xz >> 8n) ^ T_XZ[Number((xz ^ b) & 0xffn)]);
    }
    xz ^= M64;
    return {
      bytes: bytes.length,
      ecma182Hex: ecma.toString(16).padStart(16, '0'),
      ecma182Dec: ecma.toString(10),
      xzHex: xz.toString(16).padStart(16, '0'),
      xzDec: xz.toString(10)
    };
  }
  function run(input, mode = 'Both') {
    const r = computeCrc64(input);
    if (mode === 'CRC-64/ECMA-182') return r.ecma182Hex;
    if (mode === 'CRC-64/XZ') return r.xzHex;
    return [
      `UTF-8 bytes    : ${r.bytes}`,
      `CRC-64/ECMA-182: 0x${r.ecma182Hex} (dec: ${r.ecma182Dec})`,
      `CRC-64/XZ      : 0x${r.xzHex} (dec: ${r.xzDec})`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, computeCrc64, run, panelConfig: {
    sample: '123456789', modes: ['Both', 'CRC-64/ECMA-182', 'CRC-64/XZ'], code: true,
    placeholder: 'Type UTF-8 text to compute 64-bit CRC checksums…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
