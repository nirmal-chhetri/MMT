(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["uuid-v1-v3-v5-inspect"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 256;
  const GREG_EPOCH_OFFSET_100NS = 122192928000000000n;
  const enc = new TextEncoder();
  const VER_NOTES = {
    1: 'v1 (Gregorian 100ns timestamp + MAC node)', 2: 'v2 (DCE Security)', 3: 'v3 (MD5 namespace hash)',
    4: 'v4 (Random CSPRNG)', 5: 'v5 (SHA-1 namespace hash)', 6: 'v6 (Reordered Gregorian timestamp)',
    7: 'v7 (Unix ms timestamp + random)', 8: 'v8 (Custom vendor layout)'
  };
  function inspectUuid(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 256 byte limit.');
    const s = input.trim().toLowerCase().replace(/^urn:uuid:/, '');
    if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(s)) {
      throw new Error('Enter a canonical 36-char hyphenated UUID (xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx).');
    }
    const hex = s.replace(/-/g, '');
    if (/^0{32}$/.test(hex)) return { uuid: s, kind: 'Nil UUID (all zeros)', version: 0, variant: 'Nil' };
    if (/^f{32}$/.test(hex)) return { uuid: s, kind: 'Max UUID (all ones)', version: 15, variant: 'Max' };
    const version = parseInt(hex[12], 16);
    const vByte = parseInt(hex.slice(16, 18), 16);
    const variant = (vByte & 0x80) === 0 ? 'NCS backward compatible' : (vByte & 0xc0) === 0x80 ? 'RFC 4122 / RFC 9562' : (vByte & 0xe0) === 0xc0 ? 'Microsoft COM/DCOM' : 'Future reserved';
    const info = { uuid: s, version, kind: VER_NOTES[version] || `Unknown version ${version}`, variant };
    if (version === 1) {
      const timeLow = BigInt('0x' + hex.slice(0, 8));
      const timeMid = BigInt('0x' + hex.slice(8, 12));
      const timeHi = BigInt('0x' + hex.slice(13, 16));
      const ticks = (timeHi << 48n) | (timeMid << 32n) | timeLow;
      const unixMs = Number((ticks - GREG_EPOCH_OFFSET_100NS) / 10000n);
      info.timestampIso = new Date(unixMs).toISOString();
      info.clockSeq = ((parseInt(hex.slice(16, 20), 16)) & 0x3fff);
      info.node = hex.slice(20).match(/../g).join(':');
    } else if (version === 7) {
      const unixMs = Number(BigInt('0x' + hex.slice(0, 12)));
      info.timestampIso = new Date(unixMs).toISOString();
      info.unixMs = unixMs;
    }
    return info;
  }
  function run(input, mode = 'Inspect') {
    const r = inspectUuid(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const out = [`UUID    : ${r.uuid}`, `Version : ${r.kind}`, `Variant : ${r.variant}`];
    if (r.timestampIso) out.push(`Time UTC: ${r.timestampIso}`);
    if (r.clockSeq !== undefined) out.push(`ClockSeq: ${r.clockSeq} · Node: ${r.node}`);
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, inspectUuid, run, panelConfig: {
    sample: '0195a2b0-0000-7000-8000-000000000001', modes: ['Inspect', 'JSON'], code: true,
    placeholder: 'Paste any UUID (v1, v3, v4, v5, v7, Nil, Max)…', limitText: 'Up to 256 bytes', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
