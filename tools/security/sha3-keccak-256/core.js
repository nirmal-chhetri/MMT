(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sha3-keccak-256"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 250000;
  const enc = new TextEncoder();
  const M64 = 0xffffffffffffffffn;
  const RC = [
    0x0000000000000001n,0x0000000000008082n,0x800000000000808an,0x8000000080008000n,
    0x000000000000808bn,0x0000000080000001n,0x8000000080008081n,0x8000000000008009n,
    0x000000000000008an,0x0000000000000088n,0x0000000080008009n,0x000000008000000an,
    0x000000008000808bn,0x800000000000008bn,0x8000000000008089n,0x8000000000008003n,
    0x8000000000008002n,0x8000000000000080n,0x000000000000800an,0x800000008000000an,
    0x8000000080008081n,0x8000000000008080n,0x0000000080000001n,0x8000000080008008n
  ];
  const PI = [10,7,11,17,18,3,5,16,8,21,24,4,15,23,19,13,12,2,20,14,22,9,6,1];
  const ROTC = [1n,3n,6n,10n,15n,21n,28n,36n,45n,55n,2n,14n,27n,41n,56n,8n,25n,43n,62n,18n,39n,61n,20n,44n];
  const rotl64 = (x, n) => ((x << n) | (x >> (64n - n))) & M64;
  function keccakF1600(st) {
    const bc = new Array(5);
    for (let r = 0; r < 24; r++) {
      for (let x = 0; x < 5; x++) bc[x] = st[x] ^ st[x+5] ^ st[x+10] ^ st[x+15] ^ st[x+20];
      for (let x = 0; x < 5; x++) {
        const t = bc[(x + 4) % 5] ^ rotl64(bc[(x + 1) % 5], 1n);
        for (let y = 0; y < 25; y += 5) st[x + y] ^= t;
      }
      let cur = st[1];
      for (let i = 0; i < 24; i++) { const j = PI[i], tmp = st[j]; st[j] = rotl64(cur, ROTC[i]); cur = tmp; }
      for (let y = 0; y < 25; y += 5) {
        const t0=st[y],t1=st[y+1],t2=st[y+2],t3=st[y+3],t4=st[y+4];
        st[y]   = t0 ^ ((~t1 & M64) & t2);
        st[y+1] = t1 ^ ((~t2 & M64) & t3);
        st[y+2] = t2 ^ ((~t3 & M64) & t4);
        st[y+3] = t3 ^ ((~t4 & M64) & t0);
        st[y+4] = t4 ^ ((~t0 & M64) & t1);
      }
      st[0] ^= RC[r];
    }
  }
  function sponge256(bytes, delim) {
    const rate = 136, blocks = Math.floor(bytes.length / rate) + 1;
    const pad = new Uint8Array(blocks * rate);
    pad.set(bytes, 0);
    pad[bytes.length] ^= delim;
    pad[pad.length - 1] ^= 0x80;
    const st = new Array(25).fill(0n);
    const dv = new DataView(pad.buffer);
    for (let o = 0; o < pad.length; o += rate) {
      for (let i = 0; i < 17; i++) st[i] ^= dv.getBigUint64(o + i * 8, true);
      keccakF1600(st);
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    for (let i = 0; i < 4; i++) ov.setBigUint64(i * 8, st[i], true);
    return Array.from(out, b => b.toString(16).padStart(2, '0')).join('');
  }
  function computeSha3Keccak(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const bytes = enc.encode(input);
    if (bytes.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 250,000 byte limit.');
    return { bytes: bytes.length, sha3_256: sponge256(bytes, 0x06), keccak_256: sponge256(bytes, 0x01) };
  }
  function run(input, mode = 'Both') {
    const r = computeSha3Keccak(input);
    if (mode === 'SHA3-256 (FIPS 202)') return r.sha3_256;
    if (mode === 'Keccak-256 (Ethereum)') return '0x' + r.keccak_256;
    return [`UTF-8 bytes: ${r.bytes}`, `SHA3-256   : ${r.sha3_256}`, `Keccak-256 : 0x${r.keccak_256}`].join('\n');
  }
  return { MAX_INPUT_BYTES, computeSha3Keccak, run, panelConfig: {
    sample: 'abc', modes: ['Both', 'SHA3-256 (FIPS 202)', 'Keccak-256 (Ethereum)'], code: true,
    placeholder: 'Type UTF-8 text to hash with SHA3-256 / Keccak-256…', limitText: 'Up to 250,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
