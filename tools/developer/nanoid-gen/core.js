(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["nanoid-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const ALPHABETS = {
    'URL-safe (64)': 'useandom-26T198340PX75pxJACKVERYMINDBUSHWOLF_GQZbfghjklqvwyzrict',
    'Alphanumeric (62)': '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz',
    'No lookalikes (49)': '346789ABCDEFGHJKLMNPQRTUVWXYabcdefghijkmnpqrtwxyz',
    'Hex lower (16)': '0123456789abcdef'
  };
  const enc = new TextEncoder();
  function randomNanoId(size, alphabet) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const mask = (2 << (31 - Math.clz32((alphabet.length - 1) | 1))) - 1;
    const step = Math.ceil((1.6 * mask * size) / alphabet.length);
    let id = '';
    const buf = new Uint8Array(step);
    while (id.length < size) {
      globalThis.crypto.getRandomValues(buf);
      for (let i = 0; i < step && id.length < size; i++) {
        const idx = buf[i] & mask;
        if (idx < alphabet.length) id += alphabet[idx];
      }
    }
    return id;
  }
  function generateNanoIds(input, mode = 'URL-safe (64)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\s,;x×]+/).filter(Boolean) : ['21', '5'];
    if (parts.length > 2) throw new Error('Enter length (4–128) and optional count (1–50), e.g., "21, 5".');
    const len = Number(parts[0]), count = parts.length === 2 ? Number(parts[1]) : 5;
    if (!Number.isInteger(len) || len < 4 || len > 128) throw new Error('Length must be an integer between 4 and 128.');
    if (!Number.isInteger(count) || count < 1 || count > 50) throw new Error('Count must be an integer between 1 and 50.');
    const alpha = ALPHABETS[mode] || ALPHABETS['URL-safe (64)'];
    return Array.from({ length: count }, () => randomNanoId(len, alpha)).join('\n');
  }
  return { MAX_INPUT_BYTES, ALPHABETS, randomNanoId, generateNanoIds, panelConfig: {
    sample: '21, 5', modes: Object.keys(ALPHABETS), code: true,
    placeholder: 'Length (4–128) and count (1–50), e.g., 21, 5…', limitText: 'Unbiased Web Crypto CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generateNanoIds
  } };
}));
