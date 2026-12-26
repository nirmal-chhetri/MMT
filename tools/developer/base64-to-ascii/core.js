(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["base64-to-ascii"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function base64ToAscii(input, mode = 'UTF-8') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const s = input.trim().replace(/\s+/g, '');
    if (!s) return '';
    if (!/^[A-Za-z0-9+/]+={0,2}$/.test(s) || s.length % 4 !== 0) throw new Error('Invalid standard Base64 string.');
    let bin;
    try { bin = atob(s); } catch { throw new Error('Malformed Base64 padding.'); }
    const bytes = Uint8Array.from(bin, c => c.charCodeAt(0));
    if (mode === 'Strict ASCII' && bytes.some(b => b > 127)) throw new Error('Decoded bytes contain non-ASCII values (> 0x7F).');
    try { return dec.decode(bytes); } catch { throw new Error('Decoded bytes are not valid UTF-8.'); }
  }
  return { MAX_INPUT_BYTES, base64ToAscii, panelConfig: { sample: 'SGVsbG8sIE1NVCE=', modes: ['UTF-8', 'Strict ASCII'], code: true, placeholder: 'Paste Base64 text…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: base64ToAscii } };
}));
