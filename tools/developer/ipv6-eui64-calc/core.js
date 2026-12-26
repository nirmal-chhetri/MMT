(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv6-eui64-calc"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function calcEui64(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/[,\r\n]+/).map(s => s.trim()).filter(Boolean);
    const macStr = parts.length === 1 ? parts[0] : parts[1];
    const pfxStr = parts.length === 1 ? 'fe80::/64' : parts[0];
    const bare = macStr.replace(/[:.-]/g, '').toLowerCase();
    if (!/^[0-9a-f]{12}$/.test(bare)) throw new Error('Provide a valid 48-bit MAC (optional prefix first, e.g., 2001:db8:1::/64, 00:1a:2b:3c:4d:5e).');
    const b = Array.from({ length: 6 }, (_, i) => parseInt(bare.slice(i * 2, i * 2 + 2), 16));
    const eui = [b[0] ^ 2, b[1], b[2], 0xff, 0xfe, b[3], b[4], b[5]];
    const iid = [0,2,4,6].map(i => ((eui[i]<<8)|eui[i+1]).toString(16)).join(':');
    const pfxClean = pfxStr.replace(/\/64$/, '').replace(/:+$/, '');
    const addr = pfxClean.includes('::') ? `${pfxClean}:${iid}` : `${pfxClean}::${iid}`.replace(':::', '::');
    return { prefix: pfxStr, mac: bare.match(/../g).join(':'), interfaceId: iid, ipv6Address: addr.replace(/^fe80:0:0:0:/, 'fe80::') };
  }
  function run(input, mode = 'Summary') { const r = calcEui64(input); return mode === 'JSON' ? JSON.stringify(r, null, 2) : `Prefix      : ${r.prefix}\nMAC         : ${r.mac}\nInterface ID: ${r.interfaceId}\nIPv6 Address: ${r.ipv6Address}`; }
  return { MAX_INPUT_BYTES, calcEui64, run, panelConfig: { sample: '2001:db8:acad:1::/64, 00:1a:2b:3c:4d:5e', modes: ['Summary', 'JSON'], code: true, placeholder: '[prefix/64, ]MAC address…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
