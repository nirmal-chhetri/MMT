(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["int-to-ipv6"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const MAX_128 = (1n << 128n) - 1n;
  const enc = new TextEncoder();
  function compress(g) {
    let bs = -1, bl = 1, cs = -1, cl = 0;
    for (let i = 0; i < 8; i++) { if (g[i]===0) { if (cs===-1) cs=i; if (++cl>bl){bs=cs;bl=cl;} } else { cs=-1;cl=0; } }
    const hx = g.map(x => x.toString(16));
    return bs === -1 ? hx.join(':') : hx.slice(0, bs).join(':') + '::' + hx.slice(bs + bl).join(':');
  }
  function bigIntToIpv6(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().replace(/_/g, '');
    if (!/^(?:0x[0-9a-f]{1,32}|\d{1,39})$/i.test(s)) throw new Error('Enter an unsigned 128-bit decimal or 0x hex integer.');
    const v = BigInt(s);
    if (v < 0n || v > MAX_128) throw new Error('Value must be between 0 and 2^128 − 1.');
    const groups = Array.from({ length: 8 }, (_, i) => Number((v >> BigInt((7 - i) * 16)) & 0xffffn));
    return { decimal: v.toString(10), compressed: compress(groups), expanded: groups.map(x => x.toString(16).padStart(4, '0')).join(':') };
  }
  function run(input, mode = 'Summary') { const r = bigIntToIpv6(input); return mode === 'Compressed only' ? r.compressed : `Compressed: ${r.compressed}\nExpanded  : ${r.expanded}\nUint128   : ${r.decimal}`; }
  return { MAX_INPUT_BYTES, bigIntToIpv6, run, panelConfig: { sample: '42540766411282592856903984951653826561', modes: ['Summary', 'Compressed only'], code: true, placeholder: 'Unsigned 128-bit decimal or 0x hex integer…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
