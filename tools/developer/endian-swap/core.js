(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["endian-swap"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  function signedFromBig(u, bits) { const sb = 1n << BigInt(bits - 1); return (u & sb) ? u - (1n << BigInt(bits)) : u; }
  function swapEndian(input, widthMode = 'Auto width') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 512 byte limit.');
    const cleaned = input.trim().replace(/^0x/i, '').replace(/[\s_:-]+/g, '');
    if (!cleaned || !/^[0-9a-f]+$/i.test(cleaned) || cleaned.length % 2 !== 0) {
      throw new Error('Enter an even number of hex digits (e.g., 0x12345678 or 12 34 56 78).');
    }
    const byteCount = cleaned.length / 2;
    let targetBytes;
    if (widthMode === '16-bit') targetBytes = 2;
    else if (widthMode === '32-bit') targetBytes = 4;
    else if (widthMode === '64-bit') targetBytes = 8;
    else {
      if (![2, 4, 8].includes(byteCount)) throw new Error('Auto mode requires 2 (16-bit), 4 (32-bit), or 8 (64-bit) bytes.');
      targetBytes = byteCount;
    }
    if (byteCount > targetBytes) throw new Error(`Input has ${byteCount} bytes, exceeding ${targetBytes * 8}-bit width.`);
    const padded = cleaned.toUpperCase().padStart(targetBytes * 2, '0');
    const bytes = Array.from({ length: targetBytes }, (_, i) => padded.slice(i * 2, i * 2 + 2));
    const swapped = [...bytes].reverse();
    const bits = targetBytes * 8;
    const origVal = BigInt('0x' + bytes.join(''));
    const swapVal = BigInt('0x' + swapped.join(''));
    return {
      bits,
      originalHex: '0x' + bytes.join(''),
      swappedHex: '0x' + swapped.join(''),
      originalBytes: bytes.join(' '),
      swappedBytes: swapped.join(' '),
      originalUnsigned: origVal.toString(10),
      originalSigned: signedFromBig(origVal, bits).toString(10),
      swappedUnsigned: swapVal.toString(10),
      swappedSigned: signedFromBig(swapVal, bits).toString(10)
    };
  }
  function run(input, mode = 'Auto width') {
    const r = swapEndian(input, mode);
    return [
      `Width          : ${r.bits}-bit (${r.bits / 8} bytes)`,
      `Input   (bytes): ${r.originalBytes}  (${r.originalHex})`,
      `Swapped (bytes): ${r.swappedBytes}  (${r.swappedHex})`,
      `Input   uint/int: ${r.originalUnsigned} / ${r.originalSigned}`,
      `Swapped uint/int: ${r.swappedUnsigned} / ${r.swappedSigned}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, swapEndian, run, panelConfig: {
    sample: '0x12345678', modes: ['Auto width', '16-bit', '32-bit', '64-bit'], code: true,
    placeholder: 'e.g., 0x12345678 or 78 56 34 12…', limitText: 'Up to 512 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
