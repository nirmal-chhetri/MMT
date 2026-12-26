(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv4-to-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function ipv4ToHex(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a valid IPv4 address (e.g., 192.168.1.1).');
    const o = [1,2,3,4].map(i => { const v = +m[i]; if ((m[i].length>1&&m[i][0]==='0')||v>255) throw new Error(`Invalid octet "${m[i]}".`); return v; });
    const p = o.map(x => x.toString(16).padStart(2, '0'));
    return { ipv4: o.join('.'), hexLower: '0x' + p.join(''), hexUpper: '0x' + p.join('').toUpperCase(), hexDotted: p.map(x => '0x' + x).join('.') };
  }
  function run(input, mode = 'Summary') { const r = ipv4ToHex(input); return mode === 'Hex only' ? r.hexLower : `IPv4  : ${r.ipv4}\nHex   : ${r.hexLower} (${r.hexUpper})\nDotted: ${r.hexDotted}`; }
  return { MAX_INPUT_BYTES, ipv4ToHex, run, panelConfig: { sample: '192.168.1.1', modes: ['Summary', 'Hex only'], code: true, placeholder: 'e.g., 192.168.1.1…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
