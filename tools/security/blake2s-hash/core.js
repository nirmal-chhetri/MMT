(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["blake2s-hash"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 500000;
  const enc = new TextEncoder();
  const IV = new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]);
  const SIG = [
    [0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15],[14,10,4,8,9,15,13,6,1,12,0,2,11,7,5,3],
    [11,8,12,0,5,2,15,13,10,14,3,6,7,1,9,4],[7,9,3,1,13,12,11,14,2,6,5,10,4,0,15,8],
    [9,0,5,7,2,4,10,15,14,1,11,12,6,8,3,13],[2,12,6,10,0,11,8,3,4,13,7,5,15,14,1,9],
    [12,5,1,15,14,13,4,10,0,7,6,3,9,2,8,11],[13,11,7,14,12,1,3,9,5,0,15,4,8,6,2,10],
    [6,15,14,9,11,3,0,8,12,2,13,7,1,4,10,5],[10,2,8,4,7,6,1,5,15,11,9,14,3,12,13,0]
  ];
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));
  function compress(h, block, t, last) {
    const v = new Uint32Array(16), m = new Uint32Array(16);
    const dv = new DataView(block.buffer, block.byteOffset, 64);
    for (let i = 0; i < 16; i++) m[i] = dv.getUint32(i * 4, true);
    for (let i = 0; i < 8; i++) { v[i] = h[i]; v[i + 8] = IV[i]; }
    v[12] ^= t >>> 0;
    v[13] ^= Math.floor(t / 0x100000000) >>> 0;
    if (last) v[14] = ~v[14];
    const G = (a, b, c, d, x, y) => {
      v[a] = (v[a] + v[b] + x) >>> 0; v[d] = rotr(v[d] ^ v[a], 16) >>> 0;
      v[c] = (v[c] + v[d]) >>> 0;     v[b] = rotr(v[b] ^ v[c], 12) >>> 0;
      v[a] = (v[a] + v[b] + y) >>> 0; v[d] = rotr(v[d] ^ v[a], 8) >>> 0;
      v[c] = (v[c] + v[d]) >>> 0;     v[b] = rotr(v[b] ^ v[c], 7) >>> 0;
    };
    for (let r = 0; r < 10; r++) {
      const s = SIG[r];
      G(0,4,8,12,m[s[0]],m[s[1]]); G(1,5,9,13,m[s[2]],m[s[3]]);
      G(2,6,10,14,m[s[4]],m[s[5]]); G(3,7,11,15,m[s[6]],m[s[7]]);
      G(0,5,10,15,m[s[8]],m[s[9]]); G(1,6,11,12,m[s[10]],m[s[11]]);
      G(2,7,8,13,m[s[12]],m[s[13]]); G(3,4,9,14,m[s[14]],m[s[15]]);
    }
    for (let i = 0; i < 8; i++) h[i] ^= v[i] ^ v[i + 8];
  }
  function blake2sBytes(data, outLen = 32) {
    const h = IV.slice();
    h[0] ^= 0x01010000 ^ outLen;
    const block = new Uint8Array(64);
    let pos = 0;
    while (data.length - pos > 64) {
      compress(h, data.subarray(pos, pos + 64), pos + 64, false);
      pos += 64;
    }
    block.fill(0);
    block.set(data.subarray(pos), 0);
    compress(h, block, data.length, true);
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, h[i], true);
    return out.subarray(0, outLen);
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeBlake2s(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 500,000 byte limit.');
    const d256 = blake2sBytes(bytes, 32), d128 = blake2sBytes(bytes, 16);
    return { bytes: bytes.length, blake2s256: toHex(d256), blake2s256Base64: toB64(d256), blake2s128: toHex(d128) };
  }
  function run(input, mode = 'Summary') {
    const r = computeBlake2s(input);
    if (mode === 'BLAKE2s-256 hex') return r.blake2s256;
    if (mode === 'BLAKE2s-128 hex') return r.blake2s128;
    return [`UTF-8 bytes: ${r.bytes}`, `BLAKE2s-256: ${r.blake2s256}`, `Base64     : ${r.blake2s256Base64}`, `BLAKE2s-128: ${r.blake2s128}`].join('\n');
  }
  return { MAX_INPUT_BYTES, blake2sBytes, computeBlake2s, run, panelConfig: {
    sample: 'abc', modes: ['Summary', 'BLAKE2s-256 hex', 'BLAKE2s-128 hex'], code: true,
    placeholder: 'Type UTF-8 text to hash with RFC 7693 BLAKE2s…', limitText: 'Up to 500,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
