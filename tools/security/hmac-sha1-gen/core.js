(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["hmac-sha1-gen"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 200000;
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
  function hmacSha1(key, msg) {
    const kb = enc.encode(key), mb = enc.encode(msg);
    const k = kb.length > 64 ? sha1Bytes(kb) : kb;
    const ipad = new Uint8Array(64).fill(0x36), opad = new Uint8Array(64).fill(0x5c);
    for (let i = 0; i < k.length; i++) { ipad[i] ^= k[i]; opad[i] ^= k[i]; }
    const inner = new Uint8Array(64 + mb.length);
    inner.set(ipad, 0); inner.set(mb, 64);
    const outer = new Uint8Array(84);
    outer.set(opad, 0); outer.set(sha1Bytes(inner), 64);
    return sha1Bytes(outer);
  }
  const toHex = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0')).join('');
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function computeHmacSha1(input) {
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
    } else throw new Error('Provide "key=<secret>\nmessage=<text>" (or line 1 key, line 2+ message).');
    const dig = hmacSha1(key, msg);
    return { hex: toHex(dig), base64: toB64(dig) };
  }
  function run(input, mode = 'Summary') {
    const r = computeHmacSha1(input);
    if (mode === 'Hex only') return r.hex;
    if (mode === 'Base64 only') return r.base64;
    return [`HMAC-SHA1 (hex): ${r.hex}`, `HMAC-SHA1 (b64): ${r.base64}`, 'Note: Prefer HMAC-SHA256 or HMAC-SHA512 for new protocols.'].join('\n');
  }
  return { MAX_INPUT_BYTES, hmacSha1, computeHmacSha1, run, panelConfig: { sample: 'key=key\nmessage=The quick brown fox jumps over the lazy dog', modes: ['Summary', 'Hex only', 'Base64 only'], code: true, placeholder: 'key=<secret>\nmessage=<payload>…', limitText: 'Up to 200,000 bytes', maxInputBytes: MAX_INPUT_BYTES, run } };
}));
