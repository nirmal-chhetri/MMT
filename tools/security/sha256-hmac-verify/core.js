(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sha256-hmac-verify"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  const K256 = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  const rotr32 = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0 = 0x6a09e667|0, h1 = 0xbb67ae85|0, h2 = 0x3c6ef372|0, h3 = 0xa54ff53a|0;
    let h4 = 0x510e527f|0, h5 = 0x9b05688c|0, h6 = 0x1f83d9ab|0, h7 = 0x5be0cd19|0;
    const w = new Uint32Array(64);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4, false);
      for (let i = 16; i < 64; i++) w[i] = (w[i-16] + (rotr32(w[i-15],7)^rotr32(w[i-15],18)^(w[i-15]>>>3)) + w[i-7] + (rotr32(w[i-2],17)^rotr32(w[i-2],19)^(w[i-2]>>>10))) | 0;
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rotr32(e,6)^rotr32(e,11)^rotr32(e,25)) + ((e&f)^(~e&g)) + K256[i] + w[i]) | 0;
        const t2 = ((rotr32(a,2)^rotr32(a,13)^rotr32(a,22)) + ((a&b)^(a&c)^(b&c))) | 0;
        h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4,h5,h6,h7].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }
  function hmacSha256(keyStr, msgStr) {
    const kb = enc.encode(keyStr), mb = enc.encode(msgStr);
    const k = kb.length > 64 ? sha256Bytes(kb) : kb;
    const ipad = new Uint8Array(64).fill(0x36), opad = new Uint8Array(64).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const inner = new Uint8Array(64 + mb.length);
    inner.set(ipad, 0); inner.set(mb, 64);
    const outer = new Uint8Array(96);
    outer.set(opad, 0); outer.set(sha256Bytes(inner), 64);
    return sha256Bytes(outer);
  }
  function constTimeEqHex(a, b) {
    const la = a.toLowerCase(), lb = b.toLowerCase();
    const len = Math.max(la.length, lb.length);
    let diff = la.length ^ lb.length;
    for (let i = 0; i < len; i++) diff |= (la.charCodeAt(i) || 0) ^ (lb.charCodeAt(i) || 0);
    return diff === 0;
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function verifyHmac(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const m = Object.create(null);
    for (const ln of input.split(/\r?\n/)) {
      const idx = ln.indexOf('=');
      if (idx === -1) continue;
      const k = ln.slice(0, idx).trim().toLowerCase();
      if (['key','message','signature'].includes(k)) m[k] = ln.slice(idx + 1);
    }
    if (m.key === undefined || m.message === undefined) throw new Error('Provide key=... and message=... (and optional signature=...) lines.');
    const dig = hmacSha256(m.key, m.message);
    const hex = toHex(dig), b64 = toB64(dig);
    let verified = null;
    if (m.signature !== undefined && m.signature.trim()) {
      const rawSig = m.signature.trim().replace(/^sha256=/i, '');
      verified = /^[0-9a-f]{64}$/i.test(rawSig) ? constTimeEqHex(hex, rawSig) : constTimeEqHex(b64, rawSig);
    }
    return { hmacHex: hex, hmacBase64: b64, githubHeader: 'sha256=' + hex, verified };
  }
  function run(input, mode = 'Verify') {
    const r = verifyHmac(input);
    if (mode === 'JSON') return JSON.stringify(r, null, 2);
    const status = r.verified === null ? 'COMPUTED (no signature provided)' : r.verified ? 'MATCH (constant-time verified)' : 'MISMATCH (invalid signature)';
    return [`Status : ${status}`, `Hex    : ${r.hmacHex}`, `Header : ${r.githubHeader}`, `Base64 : ${r.hmacBase64}`].join('\n');
  }
  return { MAX_INPUT_BYTES, hmacSha256, constTimeEqHex, verifyHmac, run, panelConfig: {
    sample: 'key=demo-webhook-secret\nmessage={"event":"ping"}\nsignature=sha256=0195018a3134359e22d5e0a2a642f00eef5dcff2775811ac140a82273539025c',
    modes: ['Verify', 'JSON'], code: true,
    placeholder: 'key=<secret>\nmessage=<payload>\nsignature=<hex or sha256=hex>…', limitText: 'Up to 200,000 bytes · constant-time', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
