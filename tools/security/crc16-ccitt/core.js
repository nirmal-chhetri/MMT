(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["crc16-ccitt"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function crc16Msb(bytes, init) {
    let crc = init;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i] << 8;
      for (let b = 0; b < 8; b++) crc = (crc & 0x8000) ? (((crc << 1) ^ 0x1021) & 0xffff) : ((crc << 1) & 0xffff);
    }
    return crc;
  }
  function crc16Kermit(bytes) {
    let crc = 0;
    for (let i = 0; i < bytes.length; i++) {
      crc ^= bytes[i];
      for (let b = 0; b < 8; b++) crc = (crc & 1) ? ((crc >>> 1) ^ 0x8408) : (crc >>> 1);
    }
    return crc & 0xffff;
  }
  const hx4 = n => n.toString(16).toUpperCase().padStart(4, '0');
  function computeCrc16(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const ccitt = crc16Msb(bytes, 0xffff), xmodem = crc16Msb(bytes, 0x0000), kermit = crc16Kermit(bytes);
    return { bytes: bytes.length, ccittFalse: '0x' + hx4(ccitt), xmodem: '0x' + hx4(xmodem), kermit: '0x' + hx4(kermit) };
  }
  function run(input, mode = 'All variants') {
    const r = computeCrc16(input);
    if (mode === 'CCITT-FALSE') return r.ccittFalse;
    if (mode === 'XMODEM') return r.xmodem;
    return [`UTF-8 bytes       : ${r.bytes}`, `CRC-16/CCITT-FALSE: ${r.ccittFalse} (poly 0x1021, init 0xFFFF)`, `CRC-16/XMODEM     : ${r.xmodem} (poly 0x1021, init 0x0000)`, `CRC-16/KERMIT     : ${r.kermit} (reflected 0x8408)`].join('\n');
  }
  return { MAX_INPUT_BYTES, computeCrc16, run, panelConfig: { sample: '123456789', modes: ['All variants', 'CCITT-FALSE', 'XMODEM'], code: true, placeholder: 'Enter text (canonical check: 123456789)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
