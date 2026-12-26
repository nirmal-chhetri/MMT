(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hex-to-ascii"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function hexToAscii(input, mode = 'UTF-8') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const hex = input.trim().replace(/(?:0x|\\x)/gi, '').replace(/[\s,:-]+/g, '');
    if (!hex) return '';
    if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) {
      throw new Error('Enter an even number of valid hex digits (e.g., 48 65 6c 6c 6f).');
    }
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) {
      const b = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
      if (mode === 'Strict 7-bit ASCII' && b > 0x7f) throw new Error(`Byte 0x${b.toString(16)} is outside 7-bit ASCII (0x00–0x7F).`);
      bytes[i] = b;
    }
    try { return dec.decode(bytes); } catch { throw new Error('Hex bytes are not valid UTF-8.'); }
  }
  return { MAX_INPUT_BYTES, hexToAscii, panelConfig: {
    sample: '48 65 6c 6c 6f 2c 20 4d 4d 54 21', modes: ['UTF-8', 'Strict 7-bit ASCII'], code: true,
    placeholder: 'e.g., 48 65 6c 6c 6f, 0x48 0x69, or \\x4d\\x4d\\x54…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToAscii
  } };
}));
