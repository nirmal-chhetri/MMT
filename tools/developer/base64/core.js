(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.base64 = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 400000;
  const encoder = new TextEncoder();

  function transformBase64(text, mode) {
    if (typeof text !== 'string') {
      throw new Error('Enter text to encode or decode.');
    }
    if (encoder.encode(text).length > maxInputBytes) {
      throw new Error('Input exceeds 400,000 bytes. Shorten the input and try again.');
    }
    if (mode === 'Encode') {
      const bytes = encoder.encode(text);
      return btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
    }
    try {
      const bytes = Uint8Array.from(atob(text), char => char.charCodeAt(0));
      return new TextDecoder('utf-8', { fatal: true, ignoreBOM: true }).decode(bytes);
    } catch {
      throw new Error('Enter valid Base64 containing UTF-8 text.');
    }
  }

  const panelConfig = {
    sample: 'Hello, world!',
    modes: ['Encode', 'Decode'],
    isStats: false,
    code: false,
    placeholder: 'Type or paste text or Base64…',
    limitText: 'Up to 400,000 bytes',
    maxInputBytes,
    run: transformBase64
  };

  return { transformBase64, maxInputBytes, panelConfig };
}));
