(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sha1-md5"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
  const rotl32 = (x, n) => (x << n) | (x >>> (32 - n));
  function sha1Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0 = 0x67452301|0, h1 = 0xefcdab89|0, h2 = 0x98badcfe|0, h3 = 0x10325476|0, h4 = 0xc3d2e1f0|0;
    const w = new Int32Array(80);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl32(w[i-3]^w[i-8]^w[i-14]^w[i-16], 1);
      let a=h0,b=h1,c=h2,d=h3,e=h4;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? ((b&c)|(~b&d)) : i < 40 ? (b^c^d) : i < 60 ? ((b&c)|(b&d)|(c&d)) : (b^c^d);
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rotl32(a, 5) + f + e + k + w[i]) | 0;
        e=d;d=c;c=rotl32(b, 30);b=a;a=t;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;
    }
    const out = new Uint8Array(20), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }
  const MD5_S = [7,12,17,22,7,12,17,22,7,12,17,22,7,12,17,22,5,9,14,20,5,9,14,20,5,9,14,20,5,9,14,20,4,11,16,23,4,11,16,23,4,11,16,23,4,11,16,23,6,10,15,21,6,10,15,21,6,10,15,21,6,10,15,21];
  const MD5_K = Uint32Array.from({ length: 64 }, (_, i) => Math.floor(Math.abs(Math.sin(i + 1)) * 0x100000000) >>> 0);
  function md5Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, true);
    let a0 = 0x67452301|0, b0 = 0xefcdab89|0, c0 = 0x98badcfe|0, d0 = 0x10325476|0;
    const m = new Uint32Array(16);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) m[i] = dv.getUint32(o + i * 4, true);
      let a = a0, b = b0, c = c0, d = d0;
      for (let i = 0; i < 64; i++) {
        let f, g;
        if (i < 16) { f = (b & c) | (~b & d); g = i; }
        else if (i < 32) { f = (d & b) | (~d & c); g = (5 * i + 1) & 15; }
        else if (i < 48) { f = b ^ c ^ d; g = (3 * i + 5) & 15; }
        else { f = c ^ (b | ~d); g = (7 * i) & 15; }
        const tmp = d;
        d = c; c = b;
        b = (b + rotl32((a + f + MD5_K[i] + m[g]) | 0, MD5_S[i])) | 0;
        a = tmp;
      }
      a0 = (a0 + a) | 0; b0 = (b0 + b) | 0; c0 = (c0 + c) | 0; d0 = (d0 + d) | 0;
    }
    const out = new Uint8Array(16), ov = new DataView(out.buffer);
    [a0, b0, c0, d0].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, true));
    return out;
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  function computeLegacyHashes(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    return { bytes: bytes.length, md5: toHex(md5Bytes(bytes)), sha1: toHex(sha1Bytes(bytes)) };
  }
  function run(input, mode = 'MD5 + SHA-1') {
    const r = computeLegacyHashes(input);
    const md5 = mode === 'UPPERCASE' ? r.md5.toUpperCase() : r.md5;
    const sha1 = mode === 'UPPERCASE' ? r.sha1.toUpperCase() : r.sha1;
    if (mode === 'MD5 only') return md5;
    if (mode === 'SHA-1 only') return sha1;
    return [
      'Notice: MD5 & SHA-1 are cryptographically broken — use for legacy checksums only, not security.',
      `UTF-8 bytes: ${r.bytes}`,
      `MD5        : ${md5}`,
      `SHA-1      : ${sha1}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, md5Bytes, sha1Bytes, computeLegacyHashes, run, panelConfig: {
    sample: 'The quick brown fox jumps over the lazy dog', modes: ['MD5 + SHA-1', 'MD5 only', 'SHA-1 only', 'UPPERCASE'], code: true,
    placeholder: 'Type or paste UTF-8 text to hash locally…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
