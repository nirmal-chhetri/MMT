(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cuid2-like-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const LETTERS = 'abcdefghijklmnopqrstuvwxyz';
  const BASE36 = '0123456789abcdefghijklmnopqrstuvwxyz';
  const enc = new TextEncoder();
  function randomChar(alpha) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const limit = Math.floor(256 / alpha.length) * alpha.length;
    const b = new Uint8Array(1);
    while (true) {
      globalThis.crypto.getRandomValues(b);
      if (b[0] < limit) return alpha[b[0] % alpha.length];
    }
  }
  function makeCuid2Like(length = 24) {
    let out = randomChar(LETTERS);
    for (let i = 1; i < length; i++) out += randomChar(BASE36);
    return out;
  }
  function generateCuid2(input, mode = 'Lines') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\s,;x×]+/).filter(Boolean) : ['24', '5'];
    if (parts.length > 2) throw new Error('Enter length (8–64) and optional count (1–50), e.g., "24, 5".');
    const len = Number(parts[0]), count = parts.length === 2 ? Number(parts[1]) : 5;
    if (!Number.isInteger(len) || len < 8 || len > 64) throw new Error('Length must be an integer between 8 and 64.');
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Count must be an integer between 1 and 50.');
    const ids = Array.from({ length: count }, () => makeCuid2Like(len));
    return mode === 'JSON' ? JSON.stringify(ids, null, 2) : ids.join('\n');
  }
  return { MAX_INPUT_BYTES, makeCuid2Like, generateCuid2, panelConfig: {
    sample: '24, 5', modes: ['Lines', 'JSON'], code: true,
    placeholder: 'Length (8–64) and count (1–50), e.g., 24, 5…', limitText: 'Unbiased CSPRNG · letter-prefixed base36', maxInputBytes: MAX_INPUT_BYTES, run: generateCuid2
  } };
}));
