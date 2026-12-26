(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv4-to-binary"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function ipv4ToBinary(input, mode = 'Dotted octets') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a valid IPv4 address (e.g., 10.0.0.1).');
    const bits = [1,2,3,4].map(i => { const v = +m[i]; if ((m[i].length>1&&m[i][0]==='0')||v>255) throw new Error(`Invalid octet "${m[i]}".`); return v.toString(2).padStart(8, '0'); });
    return mode === '32-bit continuous' ? bits.join('') : bits.join('.');
  }
  return { MAX_INPUT_BYTES, ipv4ToBinary, panelConfig: { sample: '192.168.1.1', modes: ['Dotted octets', '32-bit continuous'], code: true, placeholder: 'e.g., 192.168.1.1…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run: ipv4ToBinary } };
}));
