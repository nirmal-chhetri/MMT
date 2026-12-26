(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ascii-escape-c"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  const MAP = { '\\':'\\\\', '"':'\\"', '\n':'\\n', '\r':'\\r', '\t':'\\t', '\0':'\\0', '\b':'\\b', '\f':'\\f' };
  function escapeCString(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    let out = '"';
    for (const ch of input) {
      if (MAP[ch]) out += MAP[ch];
      else {
        const cp = ch.codePointAt(0);
        if (cp >= 0x20 && cp <= 0x7e) out += ch;
        else if (cp <= 0xff) out += '\\x' + cp.toString(16).padStart(2, '0');
        else if (cp <= 0xffff) out += '\\u' + cp.toString(16).padStart(4, '0');
        else out += '\\U' + cp.toString(16).padStart(8, '0');
      }
    }
    return out + '"';
  }
  return { MAX_INPUT_BYTES, escapeCString, panelConfig: { sample: 'Line 1\t"quoted"\nPath: C:\\tmp', modes: ['C / C++ string'], code: true, placeholder: 'Paste text to escape as a C string literal…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapeCString } };
}));
