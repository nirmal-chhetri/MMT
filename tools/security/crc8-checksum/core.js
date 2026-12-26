(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["crc8-checksum"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function crc8Msb(bytes, poly, init, xorOut) {
    let c = init;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let b = 0; b < 8; b++) c = (c & 0x80) ? (((c << 1) ^ poly) & 0xff) : ((c << 1) & 0xff);
    }
    return (c ^ xorOut) & 0xff;
  }
  function crc8Maxim(bytes) {
    let c = 0;
    for (let i = 0; i < bytes.length; i++) {
      c ^= bytes[i];
      for (let b = 0; b < 8; b++) c = (c & 1) ? ((c >>> 1) ^ 0x8c) : (c >>> 1);
    }
    return c & 0xff;
  }
  const hx2 = n => '0x' + n.toString(16).toUpperCase().padStart(2, '0');
  function computeCrc8(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    return { bytes: bytes.length, smbus: hx2(crc8Msb(bytes, 0x07, 0, 0)), maximDow: hx2(crc8Maxim(bytes)), autosar: hx2(crc8Msb(bytes, 0x2f, 0xff, 0xff)) };
  }
  function run(input, mode = 'All variants') {
    const r = computeCrc8(input);
    if (mode === 'SMBus') return r.smbus;
    return [`UTF-8 bytes   : ${r.bytes}`, `CRC-8/SMBus   : ${r.smbus} (poly 0x07)`, `CRC-8/MAXIM   : ${r.maximDow} (1-Wire reflected)`, `CRC-8/AUTOSAR : ${r.autosar} (poly 0x2F, init/xor 0xFF)`].join('\n');
  }
  return { MAX_INPUT_BYTES, computeCrc8, run, panelConfig: { sample: '123456789', modes: ['All variants', 'SMBus'], code: true, placeholder: 'Enter text (canonical check: 123456789)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
