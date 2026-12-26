(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['totp'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1024;
  const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
  const B32_MAP = Object.create(null);
  for (let i = 0; i < B32.length; i++) B32_MAP[B32[i]] = i;
  const encoder = new TextEncoder();

  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  const rotl = (x, n) => (x << n) | (x >>> (32 - n));
  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  function padBlock(data) {
    const len = data.length;
    const total = Math.ceil((len + 9) / 64) * 64;
    const buf = new Uint8Array(total);
    buf.set(data, 0);
    buf[len] = 0x80;
    new DataView(buf.buffer).setBigUint64(total - 8, BigInt(len) * 8n, false);
    return buf;
  }

  function sha1Bytes(data) {
    const padded = padBlock(data);
    const dv = new DataView(padded.buffer);
    let h0 = 0x67452301 | 0, h1 = 0xefcdab89 | 0, h2 = 0x98badcfe | 0, h3 = 0x10325476 | 0, h4 = 0xc3d2e1f0 | 0;
    const w = new Int32Array(80);
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(off + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
      let a = h0, b = h1, c = h2, d = h3, e = h4;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? ((b & c) | (~b & d)) : i < 40 ? (b ^ c ^ d) : i < 60 ? ((b & c) | (b & d) | (c & d)) : (b ^ c ^ d);
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rotl(a, 5) + f + e + k + w[i]) | 0;
        e = d; d = c; c = rotl(b, 30); b = a; a = t;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0; h4 = (h4 + e) | 0;
    }
    const out = new Uint8Array(20);
    const ov = new DataView(out.buffer);
    [h0, h1, h2, h3, h4].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }

  function sha256Bytes(data) {
    const padded = padBlock(data);
    const dv = new DataView(padded.buffer);
    let h0 = 0x6a09e667 | 0, h1 = 0xbb67ae85 | 0, h2 = 0x3c6ef372 | 0, h3 = 0xa54ff53a | 0;
    let h4 = 0x510e527f | 0, h5 = 0x9b05688c | 0, h6 = 0x1f83d9ab | 0, h7 = 0x5be0cd19 | 0;
    const w = new Uint32Array(64);
    for (let off = 0; off < padded.length; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K256[i] + w[i]) | 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }
    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    [h0, h1, h2, h3, h4, h5, h6, h7].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }

  function hmacBytes(hashFn, keyBytes, msgBytes) {
    const block = 64;
    const key = keyBytes.length > block ? hashFn(keyBytes) : keyBytes;
    const inner = new Uint8Array(block + msgBytes.length);
    for (let i = 0; i < block; i++) inner[i] = (i < key.length ? key[i] : 0) ^ 0x36;
    inner.set(msgBytes, block);
    const ih = hashFn(inner);
    const outer = new Uint8Array(block + ih.length);
    for (let i = 0; i < block; i++) outer[i] = (i < key.length ? key[i] : 0) ^ 0x5c;
    outer.set(ih, block);
    return hashFn(outer);
  }

  function decodeBase32(input) {
    if (typeof input !== 'string') throw new TypeError('Secret must be a string.');
    if (encoder.encode(input).length > MAX_INPUT_BYTES) {
      throw new Error('Secret exceeds the 1,024 byte limit.');
    }
    const clean = input.toUpperCase().replace(/[\s-]+/g, '').replace(/=+$/, '');
    if (!clean) throw new Error('Enter a Base32 secret key (e.g., JBSWY3DPEHPK3PXP).');
    let bits = 0, value = 0;
    const out = [];
    for (const ch of clean) {
      if (B32_MAP[ch] === undefined) {
        throw new Error(`Invalid Base32 character "${ch}". Use A–Z and 2–7.`);
      }
      value = (value << 5) | B32_MAP[ch];
      bits += 5;
      if (bits >= 8) {
        bits -= 8;
        out.push((value >>> bits) & 0xff);
      }
    }
    if (out.length === 0) throw new Error('Base32 secret must decode to at least 1 byte.');
    return new Uint8Array(out);
  }

  function generateTotp(secretBase32, options = {}) {
    const keyBytes = decodeBase32(secretBase32);
    const algorithm = options.algorithm || 'SHA-1';
    if (algorithm !== 'SHA-1' && algorithm !== 'SHA-256') {
      throw new Error('Choose SHA-1 or SHA-256.');
    }
    const digits = options.digits === undefined ? 6 : Number(options.digits);
    if (digits !== 6 && digits !== 8) {
      throw new Error('Digits must be 6 or 8.');
    }
    const period = options.period === undefined ? 30 : Number(options.period);
    if (!Number.isInteger(period) || period < 10 || period > 120) {
      throw new Error('Period must be an integer between 10 and 120 seconds.');
    }
    const timestampMs = options.timestampMs === undefined ? Date.now() : Number(options.timestampMs);
    if (!Number.isFinite(timestampMs) || timestampMs < 0) {
      throw new Error('Timestamp must be a non-negative finite number.');
    }

    const epochSec = Math.floor(timestampMs / 1000);
    const counter = BigInt(Math.floor(epochSec / period));
    const msg = new Uint8Array(8);
    new DataView(msg.buffer).setBigUint64(0, counter, false);

    const mac = hmacBytes(algorithm === 'SHA-256' ? sha256Bytes : sha1Bytes, keyBytes, msg);
    const offset = mac[mac.length - 1] & 0x0f;
    const binCode = ((mac[offset] & 0x7f) << 24)
      | ((mac[offset + 1] & 0xff) << 16)
      | ((mac[offset + 2] & 0xff) << 8)
      | (mac[offset + 3] & 0xff);

    const mod = Math.pow(10, digits);
    const code = String(binCode % mod).padStart(digits, '0');
    const remainingSeconds = period - (epochSec % period);

    return {
      code,
      algorithm,
      digits,
      period,
      counter: counter.toString(),
      remainingSeconds
    };
  }

  return {
    MAX_INPUT_BYTES,
    decodeBase32,
    generateTotp
  };
}));
