(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hex-to-ipv4"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function hexToIpv4(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const h = input.trim().replace(/0x/gi, '').replace(/[.\s:-]+/g, '');
    if (!/^[0-9a-f]{1,8}$/i.test(h)) throw new Error('Enter up to 8 hex digits (e.g., 0xc0a80101).');
    const n = parseInt(h, 16) >>> 0;
    return `${(n>>>24)&255}.${(n>>>16)&255}.${(n>>>8)&255}.${n&255}`;
  }
  return { MAX_INPUT_BYTES, hexToIpv4, panelConfig: { sample: '0xc0a80101', modes: ['IPv4'], code: true, placeholder: 'e.g., 0xc0a80101 or c0.a8.01.01…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: hexToIpv4 } };
}));
