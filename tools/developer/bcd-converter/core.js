(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["bcd-converter"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function assertSize(s) {
    if (typeof s !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(s).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
  }
  function encodeBcd(input) {
    assertSize(input);
    const s = input.trim();
    if (!/^\d+$/.test(s)) throw new Error('Enter unsigned decimal digits (0–9).');
    return Array.from(s, ch => Number(ch).toString(2).padStart(4, '0')).join(' ');
  }
  function decodeBcd(input) {
    assertSize(input);
    const bits = input.trim().replace(/[\s_-]+/g, '');
    if (!bits || bits.length % 4 !== 0 || !/^[01]+$/.test(bits)) {
      throw new Error('BCD input must be a multiple of 4 binary bits (0 and 1).');
    }
    let out = '';
    for (let i = 0; i < bits.length; i += 4) {
      const nib = bits.slice(i, i + 4), v = parseInt(nib, 2);
      if (v > 9) throw new Error(`Invalid 8421 BCD nibble "${nib}" (value ${v} > 9).`);
      out += String(v);
    }
    return out;
  }
  function run(input, mode = 'Encode') { return mode === 'Decode' ? decodeBcd(input) : encodeBcd(input); }
  return { MAX_INPUT_BYTES, encodeBcd, decodeBcd, run, panelConfig: {
    sample: '2026', modes: ['Encode', 'Decode'], code: true,
    placeholder: 'Decimal digits (2026) or 4-bit BCD nibbles…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
