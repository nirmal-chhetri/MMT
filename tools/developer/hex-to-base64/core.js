(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hex-to-base64"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  function hexToBase64(input, mode = 'Base64') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const hex = input.trim().replace(/0x/gi, '').replace(/[\s,:-]+/g, '');
    if (!hex) return '';
    if (hex.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(hex)) throw new Error('Enter an even number of hex digits (e.g., deadbeef).');
    const chars = new Array(hex.length / 2);
    for (let i = 0; i < chars.length; i++) chars[i] = String.fromCharCode(parseInt(hex.slice(i * 2, i * 2 + 2), 16));
    const b64 = btoa(chars.join(''));
    return mode === 'Base64URL' ? b64.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '') : b64;
  }
  return { MAX_INPUT_BYTES, hexToBase64, panelConfig: {
    sample: 'de ad be ef', modes: ['Base64', 'Base64URL'], code: true,
    placeholder: 'Paste hex bytes (e.g., deadbeef or de ad be ef)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToBase64
  } };
}));
