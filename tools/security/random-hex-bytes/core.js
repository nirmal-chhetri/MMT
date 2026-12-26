(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["random-hex-bytes"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MAX_BYTES = 256, MAX_COUNT = 20;
  const enc = new TextEncoder();
  function randomBytes(length) {
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const buf = new Uint8Array(length);
    globalThis.crypto.getRandomValues(buf);
    return buf;
  }
  function formatBytes(u8, mode) {
    if (mode === 'Hex (UPPER)') return Array.from(u8, b => b.toString(16).toUpperCase().padStart(2, '0')).join('');
    if (mode === 'Base64') return btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
    if (mode === 'Base64URL') return btoa(Array.from(u8, b => String.fromCharCode(b)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    if (mode === 'Uint8Array') return `new Uint8Array([${Array.from(u8).join(', ')}])`;
    return Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  }
  function generateRandomKeys(input, mode = 'Hex (lower)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim() ? input.trim().split(/[\s,;x×]+/).filter(Boolean) : ['32'];
    if (parts.length > 2) throw new Error('Enter byte length (1–256) and optional count (1–20), e.g., "32, 4".');
    const byteLen = Number(parts[0]);
    const count = parts.length === 2 ? Number(parts[1]) : 1;
    if (!Number.isInteger(byteLen) || byteLen < 1 || byteLen > MAX_BYTES) throw new Error(`Byte length must be an integer between 1 and ${MAX_BYTES}.`);
    if (!Number.isInteger(count) || count < 1 || count > MAX_COUNT) throw new Error(`Count must be an integer between 1 and ${MAX_COUNT}.`);
    const items = [];
    for (let i = 0; i < count; i++) items.push(formatBytes(randomBytes(byteLen), mode));
    return items.join('\n');
  }
  return { MAX_INPUT_BYTES, MAX_BYTES, MAX_COUNT, randomBytes, generateRandomKeys, panelConfig: {
    sample: '32, 3', modes: ['Hex (lower)', 'Hex (UPPER)', 'Base64', 'Base64URL', 'Uint8Array'], code: true,
    placeholder: 'Byte length (1–256) and optional count (1–20), e.g., 32, 3…', limitText: 'Up to 256 bytes per key · CSPRNG', maxInputBytes: MAX_INPUT_BYTES, run: generateRandomKeys
  } };
}));
