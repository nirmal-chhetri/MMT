(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["htpasswd-sha"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 4096;
  const enc = new TextEncoder();
  const rotl32 = (x, n) => (x << n) | (x >>> (32 - n));
  function sha1Bytes(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0 = 0x67452301|0, h1 = 0xefcdab89|0, h2 = 0x98badcfe|0, h3 = 0x10325476|0, h4 = 0xc3d2e1f0|0;
    const w = new Int32Array(80);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getInt32(o + i * 4, false);
      for (let i = 16; i < 80; i++) w[i] = rotl32(w[i-3]^w[i-8]^w[i-14]^w[i-16], 1);
      let a=h0,b=h1,c=h2,d=h3,e=h4;
      for (let i = 0; i < 80; i++) {
        const f = i < 20 ? ((b&c)|(~b&d)) : i < 40 ? (b^c^d) : i < 60 ? ((b&c)|(b&d)|(c&d)) : (b^c^d);
        const k = i < 20 ? 0x5a827999 : i < 40 ? 0x6ed9eba1 : i < 60 ? 0x8f1bbcdc : 0xca62c1d6;
        const t = (rotl32(a, 5) + f + e + k + w[i]) | 0;
        e=d;d=c;c=rotl32(b, 30);b=a;a=t;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;
    }
    const out = new Uint8Array(20), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return out;
  }
  const toB64 = u8 => btoa(Array.from(u8, b => String.fromCharCode(b)).join(''));
  function getSalt(hexSalt) {
    if (hexSalt !== undefined) {
      if (!/^[0-9a-f]{8,32}$/i.test(hexSalt) || hexSalt.length % 2 !== 0) throw new Error('Optional salt must be 8–32 even hex characters.');
      const out = new Uint8Array(hexSalt.length / 2);
      for (let i = 0; i < out.length; i++) out[i] = parseInt(hexSalt.slice(i * 2, i * 2 + 2), 16);
      return out;
    }
    if (!globalThis.crypto || typeof globalThis.crypto.getRandomValues !== 'function') {
      throw new Error('Web Crypto CSPRNG (crypto.getRandomValues) is unavailable.');
    }
    const s = new Uint8Array(8);
    globalThis.crypto.getRandomValues(s);
    return s;
  }
  function generateHtpasswd(input, mode = '{SSHA} salted (recommended)') {
    if (typeof input !== 'string') throw new TypeError('Input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Input exceeds the 4,096 byte limit.');
    const raw = input.trim();
    if (!raw) throw new Error('Enter "username:password" (optional ":hexsalt" for deterministic {SSHA}).');
    const parts = raw.split(':');
    if (parts.length < 2 || parts.length > 3) throw new Error('Use "username:password" format (usernames cannot contain ":").');
    const [user, pass, hexSalt] = parts;
    if (!user || /[\s\x00-\x1f]/.test(user)) throw new Error('Username must be non-empty without whitespace or control characters.');
    if (!pass) throw new Error('Password cannot be empty.');
    const pwBytes = enc.encode(pass);
    let entry;
    if (mode === '{SHA} legacy') {
      entry = `${user}:{SHA}${toB64(sha1Bytes(pwBytes))}`;
    } else {
      const salt = getSalt(hexSalt);
      const combo = new Uint8Array(pwBytes.length + salt.length);
      combo.set(pwBytes, 0); combo.set(salt, pwBytes.length);
      const digest = sha1Bytes(combo);
      const out = new Uint8Array(digest.length + salt.length);
      out.set(digest, 0); out.set(salt, digest.length);
      entry = `${user}:{SSHA}${toB64(out)}`;
    }
    return `${entry}\n\nNotice: {SHA}/{SSHA} use SHA-1 for legacy Apache/LDAP compatibility; prefer bcrypt or Argon2id for new deployments.`;
  }
  return { MAX_INPUT_BYTES, generateHtpasswd, panelConfig: {
    sample: 'demo_user:synthetic-pass-2026', modes: ['{SSHA} salted (recommended)', '{SHA} legacy'], code: true,
    placeholder: 'username:password (optional :hexsalt for {SSHA})…', limitText: 'Up to 4,096 bytes · local pure-JS', maxInputBytes: MAX_INPUT_BYTES, run: generateHtpasswd
  } };
}));
