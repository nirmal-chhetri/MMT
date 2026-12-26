(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["binary-to-ipv4"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function binaryToIpv4(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const bits = input.trim().replace(/^0b/i, '').replace(/[.\s_-]+/g, '');
    if (!/^[01]{32}$/.test(bits)) throw new Error('Enter exactly 32 binary bits (e.g., 11000000.10101000.00000001.00000001).');
    return [0,8,16,24].map(i => parseInt(bits.slice(i, i + 8), 2)).join('.');
  }
  return { MAX_INPUT_BYTES, binaryToIpv4, panelConfig: { sample: '11000000.10101000.00000001.00000001', modes: ['IPv4'], code: true, placeholder: '32 binary bits (dotted or continuous)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: binaryToIpv4 } };
}));
