(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["base85-ascii85"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
  }
  function encodeAscii85(input) {
    assertSize(input);
    const b = enc.encode(input);
    let out = '<~';
    for (let i = 0; i < b.length; i += 4) {
      const rem = Math.min(4, b.length - i);
      let v = (((b[i] || 0) * 16777216) + ((b[i+1] || 0) << 16) + ((b[i+2] || 0) << 8) + (b[i+3] || 0)) >>> 0;
      if (rem === 4 && v === 0) { out += 'z'; continue; }
      const c = new Array(5);
      for (let k = 4; k >= 0; k--) { c[k] = String.fromCharCode((v % 85) + 33); v = Math.floor(v / 85); }
      out += c.slice(0, rem + 1).join('');
    }
    return out + '~>';
  }
  function decodeAscii85(input) {
    assertSize(input);
    let s = input.trim();
    if (s.startsWith('<~') && s.endsWith('~>')) s = s.slice(2, -2);
    s = s.replace(/\s+/g, '');
    const out = [];
    for (let i = 0; i < s.length; ) {
      if (s[i] === 'z') { out.push(0, 0, 0, 0); i++; continue; }
      const chunk = s.slice(i, i + 5);
      if (chunk.length === 1) throw new Error('Invalid trailing single Ascii85 character.');
      const pad = 5 - chunk.length;
      let v = 0;
      for (let k = 0; k < 5; k++) {
        const ch = k < chunk.length ? chunk.charCodeAt(k) : 117; // 'u' = 84
        if (ch < 33 || ch > 117) throw new Error(`Invalid Ascii85 character "${chunk[k]}".`);
        v = v * 85 + (ch - 33);
      }
      if (v > 0xffffffff) throw new Error('Ascii85 32-bit tuple overflow.');
      const bytes = [(v >>> 24) & 255, (v >>> 16) & 255, (v >>> 8) & 255, v & 255];
      for (let k = 0; k < 4 - pad; k++) out.push(bytes[k]);
      i += chunk.length;
    }
    try { return dec.decode(new Uint8Array(out)); } catch { throw new Error('Decoded Ascii85 bytes are not valid UTF-8.'); }
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeAscii85(input) : encodeAscii85(input); }
  return { MAX_INPUT_BYTES, encodeAscii85, decodeAscii85, run, panelConfig: { sample: 'Man is distinguished, not only by his reason', modes: ['Encode', 'Decode'], code: true, placeholder: 'Plain UTF-8 text or <~Ascii85~> string…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
