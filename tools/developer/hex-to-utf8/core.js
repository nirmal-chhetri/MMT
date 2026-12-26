(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hex-to-utf8"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function hexToUtf8(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const hex = input.trim().replace(/(?:0x|\\x|%)/gi, '').replace(/[\s,:-]+/g, '');
    if (!hex) return '';
    if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) throw new Error('Enter an even number of hex digits.');
    const bytes = new Uint8Array(hex.length / 2);
    for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    try { return dec.decode(bytes); } catch { throw new Error('Byte sequence is not valid UTF-8.'); }
  }
  return { MAX_INPUT_BYTES, hexToUtf8, panelConfig: { sample: 'c3 a9 20 f0 9f 9a 80', modes: ['Decode UTF-8'], code: true, placeholder: 'Hex bytes (e.g., c3 a9 20 f0 9f 9a 80)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToUtf8 } };
}));
