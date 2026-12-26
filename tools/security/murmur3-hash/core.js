(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["murmur3-hash"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const rotl = (x, r) => (x << r) | (x >>> (32 - r));
  function murmur3_32(input, seed = 0) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const d = enc.encode(input);
    if (d.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    let h = seed >>> 0;
    const len = d.length, nblocks = len >> 2;
    for (let i = 0; i < nblocks; i++) {
      const o = i * 4;
      let k = (d[o] | (d[o+1] << 8) | (d[o+2] << 16) | (d[o+3] << 24)) >>> 0;
      k = Math.imul(k, 0xcc9e2d51); k = rotl(k, 15); k = Math.imul(k, 0x1b873593);
      h ^= k; h = rotl(h, 13); h = (Math.imul(h, 5) + 0xe6546b64) | 0;
    }
    let k1 = 0, tail = nblocks * 4;
    switch (len & 3) {
      case 3: k1 ^= d[tail + 2] << 16;
      case 2: k1 ^= d[tail + 1] << 8;
      case 1: k1 ^= d[tail]; k1 = Math.imul(k1, 0xcc9e2d51); k1 = rotl(k1, 15); k1 = Math.imul(k1, 0x1b873593); h ^= k1;
    }
    h ^= len; h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b); h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35); h ^= h >>> 16;
    const u = h >>> 0;
    return { seed: seed >>> 0, hex: u.toString(16).padStart(8, '0'), decimal: u };
  }
  function run(input, mode = 'Seed 0') {
    const r = murmur3_32(input, mode === 'Seed 42' ? 42 : 0);
    return `MurmurHash3_32 (seed ${r.seed}): 0x${r.hex} (uint32: ${r.decimal})`;
  }
  return { MAX_INPUT_BYTES, murmur3_32, run, panelConfig: { sample: 'hello', modes: ['Seed 0', 'Seed 42'], code: true, placeholder: 'Enter text to hash with MurmurHash3_x86_32…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
