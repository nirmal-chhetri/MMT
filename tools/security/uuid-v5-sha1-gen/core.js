(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["uuid-v5-sha1-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 8192;
  const NS = { DNS:'6ba7b810-9dad-11d1-80b4-00c04fd430c8', URL:'6ba7b811-9dad-11d1-80b4-00c04fd430c8', OID:'6ba7b812-9dad-11d1-80b4-00c04fd430c8', X500:'6ba7b814-9dad-11d1-80b4-00c04fd430c8' };
  const enc = new TextEncoder();
  const rotl32 = (x, n) => (x << n) | (x >>> (32 - n));
  function sha1Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0=0x67452301|0,h1=0xefcdab89|0,h2=0x98badcfe|0,h3=0x10325476|0,h4=0xc3d2e1f0|0;
    const w = new Int32Array(80);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl32(w[i-3]^w[i-8]^w[i-14]^w[i-16], 1);
      let a=h0,b=h1,c=h2,d=h3,e=h4;
      for (let i = 0; i < 80; i++) {
        const f = i<20?((b&c)|(~b&d)):i<40?(b^c^d):i<60?((b&c)|(b&d)|(c&d)):(b^c^d);
        const k = i<20?0x5a827999:i<40?0x6ed9eba1:i<60?0x8f1bbcdc:0xca62c1d6;
        const t = (rotl32(a,5)+f+e+k+w[i])|0;
        e=d;d=c;c=rotl32(b,30);b=a;a=t;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;
    }
    const out = new Uint8Array(20), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4].forEach((v,i)=>ov.setUint32(i*4,v>>>0,false));
    return out;
  }
  function uuidToBytes(u) {
    const hex = u.trim().toLowerCase().replace(/-/g, '');
    if (!/^[0-9a-f]{32}$/.test(hex)) throw new Error(`Invalid namespace UUID "${u}".`);
    return Uint8Array.from({ length: 16 }, (_, i) => parseInt(hex.slice(i * 2, i * 2 + 2), 16));
  }
  function generateUuidV5(name, namespace = 'DNS') {
    if (typeof name !== 'string') throw new TypeError('Name must be a string.');
    if (enc.encode(name).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 8,192 byte limit.');
    const nsUuid = NS[namespace.toUpperCase()] || namespace;
    const nsBytes = uuidToBytes(nsUuid), nameBytes = enc.encode(name);
    const buf = new Uint8Array(16 + nameBytes.length);
    buf.set(nsBytes, 0); buf.set(nameBytes, 16);
    const h = sha1Bytes(buf);
    h[6] = (h[6] & 0x0f) | 0x50; // Version 5
    h[8] = (h[8] & 0x3f) | 0x80; // RFC 9562 variant
    const hx = Array.from(h.subarray(0, 16), b => b.toString(16).padStart(2, '0')).join('');
    return `${hx.slice(0,8)}-${hx.slice(8,12)}-${hx.slice(12,16)}-${hx.slice(16,20)}-${hx.slice(20)}`;
  }
  function run(input, mode = 'DNS') {
    const raw = input.trim();
    if (!raw) throw new Error('Enter a name (e.g., www.example.com) or "namespaceUuid, name".');
    if (mode === 'Custom NS (ns, name)') {
      const idx = raw.indexOf(',');
      if (idx === -1) throw new Error('Use "<namespace-uuid>, <name>" in Custom NS mode.');
      return generateUuidV5(raw.slice(idx + 1).trim(), raw.slice(0, idx).trim());
    }
    return generateUuidV5(raw, mode);
  }
  return { MAX_INPUT_BYTES, NS, generateUuidV5, run, panelConfig: { sample: 'www.example.com', modes: ['DNS', 'URL', 'OID', 'X500', 'Custom NS (ns, name)'], code: true, placeholder: 'Name to hash (e.g., www.example.com or https://example.com)…', limitText: 'Up to 8,192 bytes · RFC 9562 §5.5', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
