(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["twos-complement"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function convertTwos(input, widthMode = '8-bit') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/_/g, '');
    if (!s) throw new Error('Enter a signed integer (-42), 0b binary (0b11010110), or 0x hex (0xD6).');
    const bits = widthMode === '64-bit' ? 64 : widthMode === '32-bit' ? 32 : widthMode === '16-bit' ? 16 : 8;
    const mod = 1n << BigInt(bits), minS = -(1n << BigInt(bits - 1)), maxS = (1n << BigInt(bits - 1)) - 1n;
    let u;
    if (/^0b[01]+$/i.test(s)) {
      if (s.length - 2 > bits) throw new Error(`Binary literal exceeds ${bits} bits.`);
      u = BigInt(s) & (mod - 1n);
    } else if (/^0x[0-9a-f]+$/i.test(s)) {
      if ((s.length - 2) * 4 > bits) throw new Error(`Hex literal exceeds ${bits} bits.`);
      u = BigInt(s) & (mod - 1n);
    } else if (/^[+-]?\d+$/.test(s)) {
      const n = BigInt(s);
      if (n < minS || n > maxS) throw new Error(`Signed ${bits}-bit integer must be between ${minS} and ${maxS}.`);
      u = n < 0n ? mod + n : n;
    } else {
      throw new Error('Enter a signed decimal integer, 0b binary, or 0x hex value.');
    }
    const signed = u >= (mod >> 1n) ? u - mod : u;
    const bin = u.toString(2).padStart(bits, '0');
    return {
      bits, signed: signed.toString(10), unsigned: u.toString(10),
      binary: bin.replace(/(.{4})(?=.)/g, '$1 '),
      hex: '0x' + u.toString(16).toUpperCase().padStart(bits / 4, '0'),
      onesComplement: ((~u) & (mod - 1n)).toString(2).padStart(bits, '0').replace(/(.{4})(?=.)/g, '$1 ')
    };
  }
  function run(input, mode = '8-bit') {
    const r = convertTwos(input, mode);
    return [
      `Width           : ${r.bits}-bit`,
      `Signed decimal  : ${r.signed}`,
      `Unsigned decimal: ${r.unsigned}`,
      `Two's comp bin  : ${r.binary}`,
      `Hexadecimal     : ${r.hex}`,
      `Bitwise NOT (~) : ${r.onesComplement}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, convertTwos, run, panelConfig: {
    sample: '-42', modes: ['8-bit', '16-bit', '32-bit', '64-bit'], code: true,
    placeholder: 'e.g., -42, 0b11010110, or 0xD6…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
