(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["xxhash32-hash"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const P1 = 2654435761, P2 = 2246822519, P3 = 3266489917, P4 = 668265263, P5 = 374761393;
  const enc = new TextEncoder();
  const rotl = (x, r) => (x << r) | (x >>> (32 - r));
  const u32le = (d, o) => (d[o] | (d[o+1]<<8) | (d[o+2]<<16) | (d[o+3]<<24)) >>> 0;
  function xxhash32(input, seed = 0) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    const d = enc.encode(input);
    if (d.length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const len = d.length;
    let h, p = 0;
    if (len >= 16) {
      let v1 = (seed + P1 + P2) | 0, v2 = (seed + P2) | 0, v3 = seed | 0, v4 = (seed - P1) | 0;
      const lim = len - 16;
      const round = (acc, lane) => Math.imul(rotl((acc + Math.imul(lane, P2)) | 0, 13), P1);
      while (p <= lim) {
        v1 = round(v1, u32le(d, p)); p += 4;
        v2 = round(v2, u32le(d, p)); p += 4;
        v3 = round(v3, u32le(d, p)); p += 4;
        v4 = round(v4, u32le(d, p)); p += 4;
      }
      h = (rotl(v1, 1) + rotl(v2, 7) + rotl(v3, 12) + rotl(v4, 18)) | 0;
    } else {
      h = (seed + P5) | 0;
    }
    h = (h + len) | 0;
    while (p + 4 <= len) { h = Math.imul(rotl((h + Math.imul(u32le(d, p), P3)) | 0, 17), P4); p += 4; }
    while (p < len) { h = Math.imul(rotl((h + Math.imul(d[p++], P5)) | 0, 11), P1); }
    h ^= h >>> 15; h = Math.imul(h, P2); h ^= h >>> 13; h = Math.imul(h, P3); h ^= h >>> 16;
    const u = h >>> 0;
    return { seed: seed >>> 0, hex: u.toString(16).padStart(8, '0'), decimal: u };
  }
  function run(input, mode = 'Seed 0') {
    const r = xxhash32(input, mode === 'Seed 42' ? 42 : 0);
    return `xxHash32 (seed ${r.seed}): 0x${r.hex} (uint32: ${r.decimal})`;
  }
  return { MAX_INPUT_BYTES, xxhash32, run, panelConfig: { sample: 'abc', modes: ['Seed 0', 'Seed 42'], code: true, placeholder: 'Enter text to hash with xxHash32…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
