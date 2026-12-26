(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv4-wildcard-mask"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const toIp = n => `${(n>>>24)&255}.${(n>>>16)&255}.${(n>>>8)&255}.${n&255}`;
  function calcWildcard(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    let mask;
    const pm = /^\/?(\d{1,2})$/.exec(s);
    if (pm) {
      const p = Number(pm[1]);
      if (p > 32) throw new Error('Prefix must be 0–32.');
      mask = p === 0 ? 0 : ((0xffffffff << (32 - p)) >>> 0);
    } else {
      const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(s);
      if (!m) throw new Error('Enter /prefix (e.g., /24) or subnet mask (e.g., 255.255.252.0).');
      const o = [1,2,3,4].map(i => { const v = +m[i]; if (v > 255) throw new Error('Invalid octet.'); return v; });
      mask = (((o[0]<<24)|(o[1]<<16)|(o[2]<<8)|o[3]) >>> 0);
      const inv = (~mask) >>> 0;
      if (((inv + 1) & inv) !== 0) throw new Error('Mask is not a contiguous IPv4 subnet mask.');
    }
    const wild = (~mask) >>> 0;
    const prefix = mask === 0 ? 0 : 32 - Math.clz32(wild === 0 ? 0 : wild) === 0 ? 32 : (mask.toString(2).match(/1/g) || []).length;
    return { prefix: '/' + prefix, subnetMask: toIp(mask), wildcardMask: toIp(wild), hostCount: Math.pow(2, 32 - prefix) };
  }
  function run(input, mode = 'Summary') {
    const r = calcWildcard(input);
    return mode === 'Wildcard only' ? r.wildcardMask : `CIDR prefix  : ${r.prefix}\nSubnet mask  : ${r.subnetMask}\nWildcard mask: ${r.wildcardMask}\nBlock size   : ${r.hostCount.toLocaleString()} addresses`;
  }
  return { MAX_INPUT_BYTES, calcWildcard, run, panelConfig: { sample: '255.255.252.0', modes: ['Summary', 'Wildcard only'], code: true, placeholder: 'e.g., /22 or 255.255.252.0…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
