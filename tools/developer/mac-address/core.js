(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["mac-address"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const enc = new TextEncoder();
  function parseMac(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim();
    if (!/^(?:[0-9a-f]{2}(?:[:-][0-9a-f]{2}){5}|[0-9a-f]{4}\.[0-9a-f]{4}\.[0-9a-f]{4}|[0-9a-f]{12})$/i.test(s)) {
      throw new Error('Enter a valid 48-bit MAC (00:1A:2B:3C:4D:5E, 00-1A-2B-3C-4D-5E, 001a.2b3c.4d5e, or 12 hex digits).');
    }
    const bare = s.replace(/[:.-]/g, '').toLowerCase();
    const bytes = Array.from({ length: 6 }, (_, i) => parseInt(bare.slice(i * 2, i * 2 + 2), 16));
    const hx = bytes.map(b => b.toString(16).padStart(2, '0'));
    const isBroadcast = bytes.every(b => b === 0xff);
    const cast = isBroadcast ? 'Broadcast (FF:FF:FF:FF:FF:FF)' : (bytes[0] & 1) ? 'Multicast' : 'Unicast';
    const admin = (bytes[0] & 2) ? 'Locally administered (LAA)' : 'Universally administered (UAA)';
    const eui = [bytes[0] ^ 0x02, bytes[1], bytes[2], 0xff, 0xfe, bytes[3], bytes[4], bytes[5]];
    const groups = [0, 2, 4, 6].map(i => ((eui[i] << 8) | eui[i + 1]).toString(16));
    return {
      colonLower: hx.join(':'),
      colonUpper: hx.join(':').toUpperCase(),
      hyphenUpper: hx.join('-').toUpperCase(),
      ciscoDot: `${hx[0]}${hx[1]}.${hx[2]}${hx[3]}.${hx[4]}${hx[5]}`,
      bare,
      oui: hx.slice(0, 3).join(':').toUpperCase(),
      nic: hx.slice(3).join(':').toUpperCase(),
      cast,
      admin,
      eui64: eui.map(b => b.toString(16).padStart(2, '0')).join(':'),
      ipv6LinkLocal: 'fe80::' + groups.join(':')
    };
  }
  function run(input, mode = 'Inspect & format') {
    const r = parseMac(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    return [
      `Colon (upper)  : ${r.colonUpper}`,
      `Colon (lower)  : ${r.colonLower}`,
      `Hyphen         : ${r.hyphenUpper}`,
      `Cisco dot      : ${r.ciscoDot}`,
      `Bare           : ${r.bare}`,
      `OUI / NIC      : ${r.oui} / ${r.nic}`,
      `Transmission   : ${r.cast}`,
      `Administration : ${r.admin}`,
      `Modified EUI-64: ${r.eui64}`,
      `IPv6 Link-Local: ${r.ipv6LinkLocal}`
    ].join('\n');
  }
  return { MAX_INPUT_BYTES, parseMac, run, panelConfig: {
    sample: '00:1a:2b:3c:4d:5e', modes: ['Inspect & format', 'JSON'], code: true,
    placeholder: 'e.g., 00:1A:2B:3C:4D:5E or 001a.2b3c.4d5e…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
