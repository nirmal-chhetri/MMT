(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["unicode-inspect"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  function inspectUnicode(text) {
    if (typeof text !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(text).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    if (!text) throw new Error('Enter text or emoji to inspect Unicode code points.');
    const items = [];
    let idx = 0;
    for (const ch of text) {
      const cp = ch.codePointAt(0);
      const uHex = 'U+' + cp.toString(16).toUpperCase().padStart(4, '0');
      const utf8Hex = Array.from(enc.encode(ch), b => b.toString(16).toUpperCase().padStart(2, '0')).join(' ');
      const utf16 = [];
      for (let i = 0; i < ch.length; i++) utf16.push('0x' + ch.charCodeAt(i).toString(16).toUpperCase().padStart(4, '0'));
      const display = cp < 0x20 || cp === 0x7f ? `<ctrl ${uHex}>` : cp === 0x20 ? '<space>' : ch;
      items.push({ index: idx++, char: display, codePoint: cp, hex: uHex, utf8: utf8Hex, utf16: utf16.join(' '), surrogatePair: ch.length === 2 });
    }
    return items;
  }
  function run(input, mode = 'Table') {
    const items = inspectUnicode(input);
    if (mode === 'JSON') return JSON.stringify(items, null, 2);
    return ['IDX  CHAR        CODE       UTF-8        UTF-16', ...items.map(r => `${String(r.index).padStart(3)}  ${r.char.padEnd(10)}  ${r.hex.padEnd(9)}  ${r.utf8.padEnd(11)}  ${r.utf16}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectUnicode, run, panelConfig: {
    sample: 'Aé東京🚀', modes: ['Table', 'JSON'], code: true,
    placeholder: 'Paste text, accents, or emoji…', limitText: 'Up to 4,096 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
