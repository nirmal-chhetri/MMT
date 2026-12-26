(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["csrf-token-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function genCsrfTokens(input, mode = 'Base64URL (256-bit)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') throw new Error('Web Crypto CSPRNG is unavailable.');
    const parts = input.trim() ? input.trim().split(/[,\s]+/).filter(Boolean) : ['5'];
    const count = Number(parts[0]);
    if (!Number.isInteger(count) || count < 1 || count > 25) throw new Error('Count must be an integer between 1 and 25.');
    const byteLen = mode.includes('512-bit') ? 64 : 32;
    const isHex = mode.startsWith('Hex');
    const out = [];
    for (let i = 0; i < count; i++) {
      const b = new Uint8Array(byteLen);
      globalThis.crypto.getRandomValues(b);
      out.push(isHex ? Array.from(b, x => x.toString(16).padStart(2, '0')).join('') : btoa(Array.from(b, x => String.fromCharCode(x)).join('')).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
    }
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, genCsrfTokens, panelConfig: { sample: '5', modes: ['Base64URL (256-bit)', 'Hex (256-bit)', 'Base64URL (512-bit)'], code: true, placeholder: 'Token count (1–25)…', limitText: 'CSPRNG · 256/512-bit entropy', maxInputBytes: MAX_INPUT_BYTES, run: genCsrfTokens } };
}));
