(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["utf8-to-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  function utf8ToHex(input, mode = 'Spaced') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const b = enc.encode(input);
    if (b.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const hx = Array.from(b, x => x.toString(16).padStart(2, '0'));
    if (mode === 'Compact') return hx.join('');
    if (mode === 'Percent (%XX)') return hx.map(h => '%' + h.toUpperCase()).join('');
    return hx.join(' ');
  }
  return { MAX_INPUT_BYTES, utf8ToHex, panelConfig: { sample: 'é 🚀', modes: ['Spaced', 'Compact', 'Percent (%XX)'], code: true, placeholder: 'Enter UTF-8 text or emoji…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: utf8ToHex } };
}));
