(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["xor-cipher-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder(), dec = new TextDecoder('utf-8', { fatal: true, ignoreBOM: true });
  function parseInput(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\r?\n/);
    if (lines.length < 2 || !lines[0].trim()) throw new Error('Line 1: key (UTF-8)\nLine 2+: text (Encode) or hex bytes (Decode).');
    return { key: enc.encode(lines[0]), body: lines.slice(1).join('\n') };
  }
  function xorBytes(data, key) {
    const out = new Uint8Array(data.length);
    for (let i = 0; i < data.length; i++) out[i] = data[i] ^ key[i % key.length];
    return out;
  }
  function run(input, mode = 'Text → XOR Hex') {
    const { key, body } = parseInput(input);
    if (mode === 'XOR Hex → Text') {
      const h = body.trim().replace(/[\s:-]+/g, '');
      if (!h || h.length % 2 !== 0 || !/^[0-9a-f]+$/i.test(h)) throw new Error('Provide even-length hex bytes on line 2+.');
      const bytes = new Uint8Array(h.length / 2);
      for (let i = 0; i < bytes.length; i++) bytes[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
      try { return dec.decode(xorBytes(bytes, key)); } catch { throw new Error('XOR output is not valid UTF-8.'); }
    }
    return Array.from(xorBytes(enc.encode(body), key), b => b.toString(16).padStart(2, '0')).join(' ');
  }
  return { MAX_INPUT_BYTES, xorBytes, run, panelConfig: { sample: 'KEY\nHello, XOR!', modes: ['Text → XOR Hex', 'XOR Hex → Text'], code: true, placeholder: 'Line 1: repeating key\nLine 2+: plaintext or hex bytes…', limitText: 'Up to 100,000 bytes · educational only', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
