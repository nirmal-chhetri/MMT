(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["python-repr-escape"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function escapePython(input, mode = 'Single-quoted repr') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    if (mode === 'Triple-quoted') return '"""' + input.replace(/\\/g, '\\\\').replace(/"""/g, '\\"\\"\\"') + '"""';
    const q = mode === 'Double-quoted' ? '"' : "'";
    let out = q;
    for (const ch of input) {
      if (ch === '\\') out += '\\\\';
      else if (ch === q) out += '\\' + q;
      else if (ch === '\n') out += '\\n';
      else if (ch === '\r') out += '\\r';
      else if (ch === '\t') out += '\\t';
      else { const cp = ch.codePointAt(0); out += cp < 0x20 || cp === 0x7f ? '\\x' + cp.toString(16).padStart(2, '0') : ch; }
    }
    return out + q;
  }
  return { MAX_INPUT_BYTES, escapePython, panelConfig: { sample: "it's a \"test\"\nline 2", modes: ['Single-quoted repr', 'Double-quoted', 'Triple-quoted'], code: true, placeholder: 'Paste text to format as Python string literal…', limitText: 'Up to 100,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run: escapePython } };
}));
