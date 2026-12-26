(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["subnet-mask-table"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  const toIp = n => `${(n>>>24)&255}.${(n>>>16)&255}.${(n>>>8)&255}.${n&255}`;
  const TABLE = Array.from({ length: 33 }, (_, p) => {
    const mask = p === 0 ? 0 : ((0xffffffff << (32 - p)) >>> 0);
    const wild = (~mask) >>> 0;
    const total = Math.pow(2, 32 - p);
    const usable = p === 32 ? 1 : p === 31 ? 2 : Math.max(0, total - 2);
    return { prefix: '/' + p, bits: p, mask: toIp(mask), wildcard: toIp(wild), total, usable };
  });
  function lookupSubnet(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 256 byte limit.');
    const q = query.trim();
    if (!q) return TABLE;
    const pm = /^\/?(\d{1,2})$/.exec(q);
    if (pm) {
      const n = Number(pm[1]);
      if (n <= 32) return [TABLE[n]];
      throw new Error('CIDR prefix must be between /0 and /32.');
    }
    const hm = /^(?:>=|min\s+)?(\d+)\s*hosts?$/i.exec(q);
    if (hm) {
      const need = Number(hm[1]);
      const match = [...TABLE].reverse().find(r => r.usable >= need);
      if (!match) throw new Error('No IPv4 CIDR block fits that many hosts.');
      return [match];
    }
    const exact = TABLE.filter(r => r.mask === q || r.wildcard === q);
    if (exact.length) return exact;
    throw new Error(`Enter /prefix (/24), subnet mask (255.255.255.0), or host count (e.g., "500 hosts").`);
  }
  function run(input, mode = 'Lookup') {
    const rows = mode === 'Full /0–/32 table' ? TABLE : lookupSubnet(input);
    if (mode === 'JSON') return JSON.stringify(rows, null, 2);
    return ['CIDR  SUBNET MASK      WILDCARD         USABLE HOSTS', ...rows.map(r => `${r.prefix.padEnd(4)}  ${r.mask.padEnd(15)}  ${r.wildcard.padEnd(15)}  ${r.usable.toLocaleString()}`)].join('\n');
  }
  return { MAX_INPUT_BYTES, TABLE, lookupSubnet, run, panelConfig: {
    sample: '/24', modes: ['Lookup', 'Full /0–/32 table', 'JSON'], code: true,
    placeholder: 'e.g., /24, 255.255.252.0, or 500 hosts…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
