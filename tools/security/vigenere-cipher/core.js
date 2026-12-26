(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["vigenere-cipher"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 100000;
  const enc = new TextEncoder();
  function vigenere(input, decrypt = false) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 100,000 byte limit.');
    const lines = input.split(/\r?\n/);
    if (lines.length < 2) throw new Error('Line 1: alphabetic key (e.g., LEMON)\nLine 2+: text.');
    const key = lines[0].replace(/[^A-Za-z]/g, '').toUpperCase();
    if (!key) throw new Error('Key on line 1 must contain at least one ASCII letter A–Z.');
    const text = lines.slice(1).join('\n');
    let out = '', ki = 0;
    for (const ch of text) {
      const code = ch.charCodeAt(0);
      if (code >= 65 && code <= 90) {
        const s = key.charCodeAt(ki++ % key.length) - 65;
        out += String.fromCharCode(((code - 65 + (decrypt ? 26 - s : s)) % 26) + 65);
      } else if (code >= 97 && code <= 122) {
        const s = key.charCodeAt(ki++ % key.length) - 65;
        out += String.fromCharCode(((code - 97 + (decrypt ? 26 - s : s)) % 26) + 97);
      } else out += ch;
    }
    return out;
  }
  function run(input, mode = 'Encrypt') { return vigenere(input, mode === 'Decrypt'); }
  return { MAX_INPUT_BYTES, vigenere, run, panelConfig: { sample: 'LEMON\nAttack at dawn!', modes: ['Encrypt', 'Decrypt'], code: true, placeholder: 'Line 1: alphabetic key\nLine 2+: message…', limitText: 'Up to 100,000 bytes · educational', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
