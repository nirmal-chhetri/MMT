(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['hmac'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 1000000;
  const MAX_KEY_BYTES = 65536;
  const ALGORITHMS = ['SHA-256', 'SHA-384', 'SHA-512'];
  const encoder = new TextEncoder();

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function toBytes(input, limit, label) {
    if (input instanceof Uint8Array) {
      if (input.byteLength > limit) throw new Error(`${label} exceeds the ${limit.toLocaleString()} byte limit.`);
      return input;
    }
    if (typeof input !== 'string') throw new TypeError(`${label} must be a string or Uint8Array.`);
    const bytes = encoder.encode(input);
    if (bytes.byteLength > limit) throw new Error(`${label} exceeds the ${limit.toLocaleString()} byte limit.`);
    return bytes;
  }

  function toHex(buf, uppercase = false) {
    const view = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    let hex = '';
    for (let i = 0; i < view.length; i++) hex += view[i].toString(16).padStart(2, '0');
    return uppercase ? hex.toUpperCase() : hex;
  }

  function toBase64(buf) {
    const view = buf instanceof Uint8Array ? buf : new Uint8Array(buf);
    return btoa(Array.from(view, b => String.fromCharCode(b)).join(''));
  }

  const rotr = (x, n) => (x >>> n) | (x << (32 - n));

  function sha256Bytes(data) {
    const len = data.length;
    const total = Math.ceil((len + 9) / 64) * 64;
    const padded = new Uint8Array(total);
    padded.set(data, 0);
    padded[len] = 0x80;
    const dv = new DataView(padded.buffer);
    dv.setBigUint64(total - 8, BigInt(len) * 8n, false);

    let h0 = 0x6a09e667 | 0, h1 = 0xbb67ae85 | 0, h2 = 0x3c6ef372 | 0, h3 = 0xa54ff53a | 0;
    let h4 = 0x510e527f | 0, h5 = 0x9b05688c | 0, h6 = 0x1f83d9ab | 0, h7 = 0x5be0cd19 | 0;
    const w = new Uint32Array(64);

    for (let off = 0; off < total; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) | 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w[i]) | 0;
        const t2 = ((rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      h0 = (h0 + a) | 0; h1 = (h1 + b) | 0; h2 = (h2 + c) | 0; h3 = (h3 + d) | 0;
      h4 = (h4 + e) | 0; h5 = (h5 + f) | 0; h6 = (h6 + g) | 0; h7 = (h7 + h) | 0;
    }

    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    const hs = [h0, h1, h2, h3, h4, h5, h6, h7];
    for (let i = 0; i < 8; i++) ov.setUint32(i * 4, hs[i] >>> 0, false);
    return out;
  }

  function hmacSha256Bytes(keyBytes, msgBytes) {
    const block = 64;
    const key = keyBytes.length > block ? sha256Bytes(keyBytes) : keyBytes;
    const inner = new Uint8Array(block + msgBytes.length);
    const outer = new Uint8Array(block + 32);
    for (let i = 0; i < block; i++) {
      const kb = i < key.length ? key[i] : 0;
      inner[i] = kb ^ 0x36;
      outer[i] = kb ^ 0x5c;
    }
    inner.set(msgBytes, block);
    outer.set(sha256Bytes(inner), block);
    return sha256Bytes(outer);
  }

  async function computeHmac(message, secretKey, options = {}) {
    const alg = options.algorithm || 'SHA-256';
    if (!ALGORITHMS.includes(alg)) {
      throw new Error('Choose SHA-256, SHA-384, or SHA-512.');
    }
    const msgBytes = toBytes(message, MAX_INPUT_BYTES, 'Message');
    const keyBytes = toBytes(secretKey, MAX_KEY_BYTES, 'Secret key');
    const uppercase = Boolean(options.uppercase);
    const subtle = options.subtle !== undefined
      ? options.subtle
      : (typeof globalThis !== 'undefined' && globalThis.crypto && globalThis.crypto.subtle ? globalThis.crypto.subtle : null);

    if (subtle && typeof subtle.importKey === 'function' && typeof subtle.sign === 'function') {
      // RFC 2104 pads a zero-length key with B zero bytes; WebCrypto rejects 0-byte raw keys.
      const effectiveKey = keyBytes.byteLength === 0
        ? new Uint8Array(alg === 'SHA-256' ? 64 : 128)
        : keyBytes;
      const cryptoKey = await subtle.importKey('raw', effectiveKey, { name: 'HMAC', hash: alg }, false, ['sign']);
      const sig = new Uint8Array(await subtle.sign('HMAC', cryptoKey, msgBytes));
      return {
        algorithm: alg,
        hex: toHex(sig, uppercase),
        base64: toBase64(sig),
        messageBytes: msgBytes.byteLength,
        keyBytes: keyBytes.byteLength,
        webCryptoAvailable: true
      };
    }

    if (alg !== 'SHA-256') {
      throw new Error(`HMAC-${alg} requires WebCrypto (HTTPS/localhost). Switch to SHA-256 for pure-JS file:// fallback.`);
    }
    const sig = hmacSha256Bytes(keyBytes, msgBytes);
    return {
      algorithm: 'SHA-256',
      hex: toHex(sig, uppercase),
      base64: toBase64(sig),
      messageBytes: msgBytes.byteLength,
      keyBytes: keyBytes.byteLength,
      webCryptoAvailable: false
    };
  }

  return {
    MAX_INPUT_BYTES,
    MAX_KEY_BYTES,
    ALGORITHMS,
    hmacSha256Bytes,
    computeHmac
  };
}));
