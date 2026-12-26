(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["gray-code"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function toGray(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/_/g, '');
    let n, width = 0;
    if (/^0b[01]+$/i.test(s)) { n = BigInt(s); width = s.length - 2; }
    else if (/^\d+$/.test(s)) { n = BigInt(s); }
    else throw new Error('Enter a non-negative integer (e.g., 13) or 0b binary (0b1101).');
    if (n >= (1n << 64n)) throw new Error('Value must be under 2^64.');
    const g = n ^ (n >> 1n);
    const pad = Math.max(width, n.toString(2).length);
    return { decimal: n.toString(10), binary: n.toString(2).padStart(pad, '0'), grayBinary: g.toString(2).padStart(pad, '0'), grayDecimal: g.toString(10) };
  }
  function fromGray(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/^0b/i, '').replace(/\s+/g, '');
    if (!/^[01]{1,64}$/.test(s)) throw new Error('Enter 1–64 Gray code binary bits (0 and 1).');
    let g = BigInt('0b' + s), n = g;
    while ((g >>= 1n) > 0n) n ^= g;
    return { grayBinary: s, binary: n.toString(2).padStart(s.length, '0'), decimal: n.toString(10) };
  }
  function run(input, mode = 'Encode') {
    if (mode === 'Decode') {
      const r = fromGray(input);
      return `Gray code: ${r.grayBinary}\nBinary   : ${r.binary}\nDecimal  : ${r.decimal}`;
    }
    const r = toGray(input);
    return `Decimal  : ${r.decimal}\nBinary   : ${r.binary}\nGray code: ${r.grayBinary}`;
  }
  return { MAX_INPUT_BYTES, toGray, fromGray, run, panelConfig: {
    sample: '13', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Decimal (13) or 0b binary to encode, or Gray bits to decode…', limitText: 'Up to 64-bit unsigned', maxInputBytes: MAX_INPUT_BYTES, run: (i, m) => m === 'Decode' ? fromGray(i.includes('Gray code:') ? i.split('Gray code:')[1].trim() : i).decimal : toGray(i).grayBinary
  } };
}));
