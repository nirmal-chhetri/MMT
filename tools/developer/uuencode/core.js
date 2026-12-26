(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["uuencode"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  const uuChr = v => String.fromCharCode((v & 63) === 0 ? 96 : (v & 63) + 32);
  const uuVal = c => {
    const code = c.charCodeAt(0);
    if (code === 96) return 0;
    if (code < 32 || code > 95) throw new Error(`Invalid UUencode character "${c}".`);
    return (code - 32) & 63;
  };
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function uuEncode(input) {
    assertSize(input);
    const bytes = enc.encode(input);
    const lines = ['begin 644 data.txt'];
    for (let o = 0; o < bytes.length; o += 45) {
      const n = Math.min(45, bytes.length - o);
      let line = uuChr(n);
      for (let i = 0; i < n; i += 3) {
        const b0 = bytes[o + i], b1 = i + 1 < n ? bytes[o + i + 1] : 0, b2 = i + 2 < n ? bytes[o + i + 2] : 0;
        line += uuChr(b0 >> 2) + uuChr(((b0 & 3) << 4) | (b1 >> 4)) + uuChr(((b1 & 15) << 2) | (b2 >> 6)) + uuChr(b2 & 63);
      }
      lines.push(line);
    }
    lines.push('`', 'end');
    return lines.join('\n');
  }
  function uuDecode(input) {
    assertSize(input);
    const lines = input.replace(/\r\n/g, '\n').split('\n');
    let start = lines.findIndex(l => /^begin\s+[0-7]{3,4}\s+.+$/.test(l));
    let end = lines.findIndex((l, i) => i > start && l.trim() === 'end');
    if (start === -1 || end === -1) throw new Error('UUencoded input must include "begin <mode> <filename>" and "end" lines.');
    const out = [];
    for (let i = start + 1; i < end; i++) {
      const l = lines[i];
      if (!l) continue;
      const n = uuVal(l[0]);
      if (n === 0) break;
      let p = 1, written = 0;
      while (written < n) {
        if (p + 3 >= l.length) throw new Error(`Truncated UUencode data on line ${i + 1}.`);
        const c0 = uuVal(l[p++]), c1 = uuVal(l[p++]), c2 = uuVal(l[p++]), c3 = uuVal(l[p++]);
        if (written < n) { out.push((c0 << 2) | (c1 >> 4)); written++; }
        if (written < n) { out.push(((c1 & 15) << 4) | (c2 >> 2)); written++; }
        if (written < n) { out.push(((c2 & 3) << 6) | c3); written++; }
      }
    }
    try { return dec.decode(new Uint8Array(out)); } catch { throw new Error('Decoded bytes are not valid UTF-8.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? uuDecode(input) : uuEncode(input); }
  return { MAX_INPUT_BYTES, uuEncode, uuDecode, run, panelConfig: {
    sample: 'Cat\nHello, UUencode!', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Paste text to UUencode or a begin…end block to decode…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
