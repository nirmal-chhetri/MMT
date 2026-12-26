(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["cidr-splitter"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MAX_SUBNETS = 256;
  const enc = new TextEncoder();
  const intToIp = n => `${(n>>>24)&255}.${(n>>>16)&255}.${(n>>>8)&255}.${n&255}`;
  function splitCidr(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const parts = input.trim().split(/\s*->\s*|[\r\n,]+|\s+into\s+/i).map(s => s.trim()).filter(Boolean);
    if (parts.length !== 2) throw new Error('Use "10.0.0.0/24 -> /26" or "10.0.0.0/24, 26".');
    const cm = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/.exec(parts[0]);
    if (!cm) throw new Error('Invalid source IPv4 CIDR block.');
    const oct = [1,2,3,4].map(i => { const n = Number(cm[i]); if ((cm[i].length>1 && cm[i][0]==='0') || n>255) throw new Error(`Invalid octet "${cm[i]}".`); return n; });
    const srcPrefix = Number(cm[5]);
    if (srcPrefix > 32) throw new Error('Source prefix must be 0–32.');
    const tm = /^\/?(\d{1,2})$/.exec(parts[1]);
    if (!tm) throw new Error('Target prefix must be like /26 or 26.');
    const dstPrefix = Number(tm[1]);
    if (dstPrefix < srcPrefix || dstPrefix > 32) throw new Error(`Target prefix must be between /${srcPrefix} and /32.`);
    const diff = dstPrefix - srcPrefix;
    if (diff > 8) throw new Error(`Cannot emit more than ${MAX_SUBNETS} subnets at once (max +8 prefix bits).`);
    const count = 1 << diff;
    const srcMask = srcPrefix === 0 ? 0 : ((0xffffffff << (32 - srcPrefix)) >>> 0);
    const baseNet = ((((oct[0]<<24)|(oct[1]<<16)|(oct[2]<<8)|oct[3]) >>> 0) & srcMask) >>> 0;
    const size = Math.pow(2, 32 - dstPrefix);
    const subnets = [];
    for (let i = 0; i < count; i++) {
      const net = (baseNet + i * size) >>> 0;
      const bcast = (net + size - 1) >>> 0;
      const usable = dstPrefix === 32 ? 1 : dstPrefix === 31 ? 2 : size - 2;
      subnets.push({ cidr: `${intToIp(net)}/${dstPrefix}`, network: intToIp(net), broadcast: dstPrefix >= 31 ? null : intToIp(bcast), usableHosts: usable });
    }
    return { source: `${intToIp(baseNet)}/${srcPrefix}`, targetPrefix: dstPrefix, count, subnets };
  }
  function run(input, mode = 'List') {
    const r = splitCidr(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [`Split ${r.source} into ${r.count} × /${r.targetPrefix} subnets:`, '', ...r.subnets.map((s, i) => `#${String(i+1).padStart(3)}  ${s.cidr.padEnd(18)}  usable: ${s.usableHosts.toLocaleString()}${s.broadcast ? '  bcast: ' + s.broadcast : ''}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, MAX_SUBNETS, splitCidr, run, panelConfig: {
    sample: '192.168.10.0/24 -> /26', modes: ['List', 'JSON'], code: true,
    placeholder: 'e.g., 192.168.10.0/24 -> /26', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
