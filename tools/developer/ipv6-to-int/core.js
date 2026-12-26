(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["ipv6-to-int"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function ipv6ToBigInt(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!s || (s.match(/::/g) || []).length > 1) throw new Error('Invalid IPv6 address.');
    const h = s.split('::');
    const L = h[0] ? h[0].split(':') : [], R = h.length === 2 && h[1] ? h[1].split(':') : [];
    const all = [...L, ...R];
    if (all.some(g => !/^[0-9a-f]{1,4}$/i.test(g))) throw new Error('Invalid IPv6 hextet.');
    if (h.length === 1 ? L.length !== 8 : L.length + R.length >= 8) throw new Error('Invalid IPv6 group count.');
    const groups = [...L.map(x => parseInt(x, 16)), ...(h.length === 2 ? new Array(8 - L.length - R.length).fill(0) : []), ...R.map(x => parseInt(x, 16))];
    let v = 0n;
    for (const g of groups) v = (v << 16n) | BigInt(g);
    return { expanded: groups.map(g => g.toString(16).padStart(4, '0')).join(':'), decimal: v.toString(10), hex: '0x' + v.toString(16).padStart(32, '0') };
  }
  function run(input, mode = 'Summary') { const r = ipv6ToBigInt(input); return mode === 'Decimal only' ? r.decimal : `Expanded: ${r.expanded}\nUint128 : ${r.decimal}\nHex     : ${r.hex}`; }
  return { MAX_INPUT_BYTES, ipv6ToBigInt, run, panelConfig: { sample: '2001:db8::1', modes: ['Summary', 'Decimal only'], code: true, placeholder: 'e.g., ::1 or 2001:db8::1…', limitText: 'Up to 256 bytes · 128-bit BigInt', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
