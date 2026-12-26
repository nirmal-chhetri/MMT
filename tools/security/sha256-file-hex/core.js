(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["sha256-file-hex"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 400000;
  const enc = new TextEncoder();
  const K256 = new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
  const rotr32 = (x, n) => (x >>> n) | (x << (32 - n));
  function sha256Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0=0x6a09e667|0,h1=0xbb67ae85|0,h2=0x3c6ef372|0,h3=0xa54ff53a|0,h4=0x510e527f|0,h5=0x9b05688c|0,h6=0x1f83d9ab|0,h7=0x5be0cd19|0;
    const w = new Uint32Array(64);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4, false);
      for (let i = 16; i < 64; i++) w[i] = (w[i-16]+(rotr32(w[i-15],7)^rotr32(w[i-15],18)^(w[i-15]>>>3))+w[i-7]+(rotr32(w[i-2],17)^rotr32(w[i-2],19)^(w[i-2]>>>10)))|0;
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let i = 0; i < 64; i++) {
        const t1=(h+(rotr32(e,6)^rotr32(e,11)^rotr32(e,25))+((e&f)^(~e&g))+K256[i]+w[i])|0;
        const t2=((rotr32(a,2)^rotr32(a,13)^rotr32(a,22))+((a&b)^(a&c)^(b&c)))|0;
        h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4,h5,h6,h7].forEach((v,i)=>ov.setUint32(i*4,v>>>0,false));
    return out;
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  function parseHexBytes(s) {
    const h = s.replace(/0x/gi, '').replace(/[\s,:-]+/g, '');
    if (h.length % 2 !== 0 || (h && !/^[0-9a-f]+$/i.test(h))) throw new Error('Hex bytes mode requires an even number of hex digits.');
    const u = new Uint8Array(h.length / 2);
    for (let i = 0; i < u.length; i++) u[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16);
    return u;
  }
  function hashSha256(input, mode = 'UTF-8 text') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 400,000 byte limit.');
    const lines = input.split(/\r?\n/);
    let expected = null, payload = input;
    if (lines.length >= 2 && /^expected=[0-9a-f]{64}$/i.test(lines[lines.length - 1].trim())) {
      expected = lines.pop().trim().slice(9).toLowerCase();
      payload = lines.join('\n');
    }
    const bytes = mode === 'Raw hex bytes' ? parseHexBytes(payload) : enc.encode(payload);
    const hex = toHex(sha256Bytes(bytes));
    const b64 = btoa(Array.from(sha256Bytes(bytes), b => String.fromCharCode(b)).join(''));
    return { bytes: bytes.length, sha256: hex, base64: b64, matched: expected ? hex === expected : null };
  }
  function run(input, mode = 'UTF-8 text') {
    const r = hashSha256(input, mode);
    const out = [`Bytes  : ${r.bytes}`, `SHA-256: ${r.sha256}`, `Base64 : ${r.base64}`];
    if (r.matched !== null) out.push(`Verify : ${r.matched ? 'MATCH' : 'MISMATCH'}`);
    return out.join('\n');
  }
  return { MAX_INPUT_BYTES, hashSha256, run, panelConfig: { sample: 'abc', modes: ['UTF-8 text', 'Raw hex bytes'], code: true, placeholder: 'Text or hex bytes (optional last line: expected=<64-hex>)…', limitText: 'Up to 400,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
