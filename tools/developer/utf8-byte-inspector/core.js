(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["utf8-byte-inspector"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  function inspectUtf8Bytes(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const totalBytes = enc.encode(input).length;
    if (totalBytes > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    if (!input) throw new Error('Enter text to inspect its UTF-8 byte sequence.');
    const chars = [];
    for (const ch of input) {
      const cp = ch.codePointAt(0);
      const b = enc.encode(ch);
      chars.push({
        char: cp < 0x20 || cp === 0x7f ? `<0x${cp.toString(16).padStart(2, '0')}>` : ch,
        codePoint: 'U+' + cp.toString(16).toUpperCase().padStart(4, '0'),
        byteCount: b.length,
        hex: Array.from(b, x => x.toString(16).toUpperCase().padStart(2, '0')).join(' '),
        binary: Array.from(b, x => x.toString(2).padStart(8, '0')).join(' ')
      });
    }
    return { codePoints: chars.length, utf16Units: input.length, utf8Bytes: totalBytes, chars };
  }
  function run(input, mode = 'Table') {
    const r = inspectUtf8Bytes(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Code points: ${r.codePoints} | UTF-16 code units: ${r.utf16Units} | UTF-8 bytes: ${r.utf8Bytes}`,
      '',
      'CHAR   CODE      LEN  HEX          BINARY (UTF-8 BIT LAYOUT)',
      ...r.chars.map(c => `${c.char.padEnd(5)}  ${c.codePoint.padEnd(8)}  ${c.byteCount}B   ${c.hex.padEnd(11)}  ${c.binary}`)
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, inspectUtf8Bytes, run, panelConfig: {
    sample: 'Aé€🚀', modes: ['Table', 'JSON'], code: true,
    placeholder: 'Paste ASCII, accents, CJK, or emoji…', limitText: 'Up to 4,096 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
