(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hmac-sha512-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
  const enc = new TextEncoder();
  const K512 = [0x428a2f98d728ae22n,0x7137449123ef65cdn,0xb5c0fbcfec4d3b2fn,0xe9b5dba58189dbbcn,0x3956c25bf348b538n,0x59f111f1b605d019n,0x923f82a4af194f9bn,0xab1c5ed5da6d8118n,0xd807aa98a3030242n,0x12835b0145706fben,0x243185be4ee4b28cn,0x550c7dc3d5ffb4e2n,0x72be5d74f27b896fn,0x80deb1fe3b1696b1n,0x9bdc06a725c71235n,0xc19bf174cf692694n,0xe49b69c19ef14ad2n,0xefbe4786384f25e3n,0x0fc19dc68b8cd5b5n,0x240ca1cc77ac9c65n,0x2de92c6f592b0275n,0x4a7484aa6ea6e483n,0x5cb0a9dcbd41fbd4n,0x76f988da831153b5n,0x983e5152ee66dfabn,0xa831c66d2db43210n,0xb00327c898fb213fn,0xbf597fc7beef0ee4n,0xc6e00bf33da88fc2n,0xd5a79147930aa725n,0x06ca6351e003826fn,0x142929670a0e6e70n,0x27b70a8546d22ffcn,0x2e1b21385c26c926n,0x4d2c6dfc5ac42aedn,0x53380d139d95b3dfn,0x650a73548baf63den,0x766a0abb3c77b2a8n,0x81c2c92e47edaee6n,0x92722c851482353bn,0xa2bfe8a14cf10364n,0xa81a664bbc423001n,0xc24b8b70d0f89791n,0xc76c51a30654be30n,0xd192e819d6ef5218n,0xd69906245565a910n,0xf40e35855771202an,0x106aa07032bbd1b8n,0x19a4c116b8d2d0c8n,0x1e376c085141ab53n,0x2748774cdf8eeb99n,0x34b0bcb5e19b48a8n,0x391c0cb3c5c95a63n,0x4ed8aa4ae3418acbn,0x5b9cca4f7763e373n,0x682e6ff3d6b2b8a3n,0x748f82ee5defb2fcn,0x78a5636f43172f60n,0x84c87814a1f0ab72n,0x8cc702081a6439ecn,0x90befffa23631e28n,0xa4506cebde82bde9n,0xbef9a3f7b2c67915n,0xc67178f2e372532bn,0xca273eceea26619cn,0xd186b8c721c0c207n,0xeada7dd6cde0eb1en,0xf57d4f7fee6ed178n,0x06f067aa72176fban,0x0a637dc5a2c898a6n,0x113f9804bef90daen,0x1b710b35131c471bn,0x28db77f523047d84n,0x32caab7b40c72493n,0x3c9ebe0a15c9bebcn,0x431d67c49c100d4cn,0x4cc5d4becb3e42b6n,0x597f299cfc657e2an,0x5fcb6fab3ad6faecn,0x6c44198c4a475817n];
  const M64 = 0xffffffffffffffffn;
  const rr64 = (x, n) => ((x >> n) | (x << (64n - n))) & M64;
  function sha512Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 17) / 128) * 128, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    const H = [0x6a09e667f3bcc908n,0xbb67ae8584caa73bn,0x3c6ef372fe94f82bn,0xa54ff53a5f1d36f1n,0x510e527fade682d1n,0x9b05688c2b3e6c1fn,0x1f83d9abfb41bd6bn,0x5be0cd19137e2179n];
    const w = new Array(80);
    for (let o = 0; o < tot; o += 128) {
      for (let i = 0; i < 16; i++) w[i] = dv.getBigUint64(o + i * 8, false);
      for (let i = 16; i < 80; i++) w[i] = (w[i-16]+(rr64(w[i-15],1n)^rr64(w[i-15],8n)^(w[i-15]>>7n))+w[i-7]+(rr64(w[i-2],19n)^rr64(w[i-2],61n)^(w[i-2]>>6n)))&M64;
      let [a,b,c,d,e,f,g,h] = H;
      for (let i = 0; i < 80; i++) {
        const t1=(h+(rr64(e,14n)^rr64(e,18n)^rr64(e,41n))+((e&f)^((~e&M64)&g))+K512[i]+w[i])&M64;
        const t2=((rr64(a,28n)^rr64(a,34n)^rr64(a,39n))+((a&b)^(a&c)^(b&c)))&M64;
        h=g;g=f;f=e;e=(d+t1)&M64;d=c;c=b;b=a;a=(t1+t2)&M64;
      }
      [a,b,c,d,e,f,g,h].forEach((v,i)=>{ H[i]=(H[i]+v)&M64; });
    }
    const out = new Uint8Array(64), ov = new DataView(out.buffer);
    for (let i = 0; i < 8; i++) ov.setBigUint64(i * 8, H[i], false);
    return out;
  }
  function hmacSha512(key, msg) {
    const kb = enc.encode(key), mb = enc.encode(msg);
    const k = kb.length > 128 ? sha512Bytes(kb) : kb;
    const ipad = new Uint8Array(128).fill(0x36), opad = new Uint8Array(128).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const inner = new Uint8Array(128 + mb.length);
    inner.set(ipad, 0); inner.set(mb, 128);
    const outer = new Uint8Array(192);
    outer.set(opad, 0); outer.set(sha512Bytes(inner), 128);
    return sha512Bytes(outer);
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeHmacSha512(input) {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 200,000 byte limit.');
    const lines = input.split(/\r?\n/);
    let key = null, msg = null;
    if (/^key=/i.test(lines[0] || '')) {
      key = lines[0].slice(4);
      const rest = lines.slice(1).join('\n');
      msg = /^message=/i.test(rest) ? rest.slice(8) : rest;
    } else if (lines.length >= 2) {
      key = lines[0]; msg = lines.slice(1).join('\n');
    } else throw new Error('Provide "key=<secret>\nmessage=<text>".');
    const dig = hmacSha512(key, msg);
    return { hex: toHex(dig), base64: toB64(dig) };
  }
  function run(input, mode = 'Summary') {
    const r = computeHmacSha512(input);
    if (mode === 'Hex only') return r.hex;
    if (mode === 'Base64 only') return r.base64;
    return `HMAC-SHA512 (hex): ${r.hex}\nHMAC-SHA512 (b64): ${r.base64}`;
  }
  return { MAX_INPUT_BYTES, hmacSha512, computeHmacSha512, run, panelConfig: { sample: 'key=key\nmessage=The quick brown fox jumps over the lazy dog', modes: ['Summary', 'Hex only', 'Base64 only'], code: true, placeholder: 'key=<secret>\nmessage=<payload>…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
