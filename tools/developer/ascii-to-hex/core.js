(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ascii-to-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function asciiToHex(input, mode = 'Spaced') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    if (!bytes.length) return '';
    const hx = Array.from(bytes, b => b.toString(16).padStart(2, '0'));
    if (mode === 'Compact') return hx.join('');
    if (mode === '0x prefixed') return hx.map(h => '0x' + h).join(' ');
    if (mode === '\\x escaped') return hx.map(h => '\\x' + h).join('');
    return hx.join(' ');
  }
  return { MAX_INPUT_BYTES, asciiToHex, panelConfig: {
    sample: 'Hello, MMT!', modes: ['Spaced', 'Compact', '0x prefixed', '\\x escaped'], code: true,
    placeholder: 'Type ASCII or UTF-8 text…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: asciiToHex
  } };
}));
