(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores.url = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const maxInputBytes = 400000;
  const encoder = new TextEncoder();

  function transformUrl(text, mode) {
    if (typeof text !== 'string') {
      throw new Error('Enter text to encode or decode.');
    }
    if (encoder.encode(text).length > maxInputBytes) {
      throw new Error('Input exceeds 400,000 bytes. Shorten the text and try again.');
    }
    try {
      return mode === 'Encode' ? encodeURIComponent(text) : decodeURIComponent(text);
    } catch {
      throw new Error('Check the text and any percent-encoded characters.');
    }
  }

  const panelConfig = {
    sample: 'Tea & coffee',
    modes: ['Encode', 'Decode'],
    isStats: false,
    code: false,
    placeholder: 'Type or paste text or URL component…',
    limitText: 'Up to 400,000 bytes',
    maxInputBytes,
    run: transformUrl
  };

  return { transformUrl, maxInputBytes, panelConfig };
}));
