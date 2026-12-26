(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["url-encode-all"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function urlEncodeAll(input, mode = 'Strict RFC 3986') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    if (mode === 'Every byte (%XX)') return Array.from(bytes, b => '%' + b.toString(16).toUpperCase().padStart(2, '0')).join('');
    return encodeURIComponent(input).replace(/[!'()*]/g, c => '%' + c.charCodeAt(0).toString(16).toUpperCase());
  }
  return { MAX_INPUT_BYTES, urlEncodeAll, panelConfig: { sample: "a/b?q=café (100%!) *test*", modes: ['Strict RFC 3986', 'Every byte (%XX)'], code: true, placeholder: 'Enter text to percent-encode…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: urlEncodeAll } };
}));
