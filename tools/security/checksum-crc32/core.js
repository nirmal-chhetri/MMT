(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['checksum-crc32'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1000000;
  const encoder = new TextEncoder();

  const CRC_TABLE = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let c = i;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    CRC_TABLE[i] = c >>> 0;
  }

  function toBytes(input) {
    if (input instanceof Uint8Array) {
      if (input.byteLength > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,000,000 byte limit.');
      return input;
    }
    if (typeof input !== 'string') throw new TypeError('Input must be a string or Uint8Array.');
    const bytes = encoder.encode(input);
    if (bytes.byteLength > MAX_INPUT_BYTES) throw new Error('Input exceeds the 1,000,000 byte limit.');
    return bytes;
  }

  function crc32(bytes) {
    let crc = 0xffffffff;
    for (let i = 0; i < bytes.length; i++) {
      crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
    }
    return (crc ^ 0xffffffff) >>> 0;
  }

  function adler32(bytes) {
    let a = 1, b = 0;
    for (let i = 0; i < bytes.length; i++) {
      a = (a + bytes[i]) % 65521;
      b = (b + a) % 65521;
    }
    return ((b << 16) | a) >>> 0;
  }

  function fnv1a32(bytes) {
    let h = 0x811c9dc5;
    for (let i = 0; i < bytes.length; i++) {
      h ^= bytes[i];
      h = Math.imul(h, 0x01000193);
    }
    return h >>> 0;
  }

  function fnv1a64(bytes) {
    let h = 0xcbf29ce484222325n;
    const prime = 0x100000001b3n;
    const mask = 0xffffffffffffffffn;
    for (let i = 0; i < bytes.length; i++) {
      h ^= BigInt(bytes[i]);
      h = (h * prime) & mask;
    }
    return h;
  }

  function computeChecksums(input) {
    const bytes = toBytes(input);
    const c = crc32(bytes);
    const a = adler32(bytes);
    const f32 = fnv1a32(bytes);
    const f64 = fnv1a64(bytes);
    return {
      byteLength: bytes.byteLength,
      crc32Hex: c.toString(16).padStart(8, '0'),
      crc32Dec: c,
      adler32Hex: a.toString(16).padStart(8, '0'),
      adler32Dec: a,
      fnv1a32Hex: f32.toString(16).padStart(8, '0'),
      fnv1a32Dec: f32,
      fnv1a64Hex: f64.toString(16).padStart(16, '0'),
      fnv1a64Dec: f64.toString(10)
    };
  }

  function formatChecksums(input, mode = 'Summary') {
    const r = computeChecksums(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `CRC32 (IEEE) : ${r.crc32Hex}  (uint32: ${r.crc32Dec})`,
      `Adler-32     : ${r.adler32Hex}  (uint32: ${r.adler32Dec})`,
      `FNV-1a 32-bit: ${r.fnv1a32Hex}  (uint32: ${r.fnv1a32Dec})`,
      `FNV-1a 64-bit: ${r.fnv1a64Hex}  (uint64: ${r.fnv1a64Dec})`,
      `Input bytes  : ${r.byteLength.toLocaleString()}`
    ].join('\n');
  }

  return {
    MAX_INPUT_BYTES,
    computeChecksums,
    formatChecksums,
    panelConfig: {
      sample: '123456789',
      modes: ['Summary', 'JSON'],
      code: true,
      placeholder: 'Type or paste text to compute checksums…',
      limitText: 'Up to 1,000,000 bytes',
      maxInputBytes: MAX_INPUT_BYTES,
      run: formatChecksums
    }
  };
}));
