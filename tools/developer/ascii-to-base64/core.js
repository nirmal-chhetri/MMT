(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ascii-to-base64"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function asciiToBase64(input, mode = 'Standard') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const b64 = btoa(Array.from(bytes, b => String.fromCharCode(b)).join(''));
    return mode === 'MIME (76-char lines)' ? b64.replace(/.{1,76}/g, '$&\n').trimEnd() : b64;
  }
  return { MAX_INPUT_BYTES, asciiToBase64, panelConfig: { sample: 'Hello, MMT!', modes: ['Standard', 'MIME (76-char lines)'], code: true, placeholder: 'Type ASCII or UTF-8 text…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: asciiToBase64 } };
}));
