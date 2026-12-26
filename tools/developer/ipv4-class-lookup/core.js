(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv4-class-lookup"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function lookupIpv4Class(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(input.trim());
    if (!m) throw new Error('Enter a valid IPv4 address.');
    const o = [1,2,3,4].map(i => { const v = +m[i]; if ((m[i].length>1&&m[i][0]==='0')||v>255) throw new Error('Invalid octet.'); return v; });
    const a = o[0];
    const cls = a < 128 ? ['A','/8','255.0.0.0','0xxxxxxx','0.0.0.0 – 127.255.255.255']
      : a < 192 ? ['B','/16','255.255.0.0','10xxxxxx','128.0.0.0 – 191.255.255.255']
      : a < 224 ? ['C','/24','255.255.255.0','110xxxxx','192.0.0.0 – 223.255.255.255']
      : a < 240 ? ['D','N/A (Multicast)','—','1110xxxx','224.0.0.0 – 239.255.255.255']
      : ['E','N/A (Reserved)','—','1111xxxx','240.0.0.0 – 255.255.255.255'];
    return { ipv4: o.join('.'), class: cls[0], defaultPrefix: cls[1], defaultMask: cls[2], leadingBits: cls[3], range: cls[4] };
  }
  function run(input, mode = 'Summary') {
    const r = lookupIpv4Class(input);
    return mode === 'JSON' ? JSON.stringify(r, null, 2) : `IPv4         : ${r.ipv4}\nLegacy Class : Class ${r.class} (${r.leadingBits})\nDefault Mask : ${r.defaultMask} (${r.defaultPrefix})\nClass Range  : ${r.range}`;
  }
  return { MAX_INPUT_BYTES, lookupIpv4Class, run, panelConfig: { sample: '172.16.0.1', modes: ['Summary', 'JSON'], code: true, placeholder: 'Enter IPv4 address (e.g., 10.0.0.1, 172.16.0.1, 224.0.0.1)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
