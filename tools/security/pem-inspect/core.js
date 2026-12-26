(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores['pem-inspect'] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 65536, MAX_DEPTH = 32;
  const enc = new TextEncoder(), utf8 = new TextDecoder('utf-8', { fatal: false });
  const OIDS = Object.assign(Object.create(null), {
    '1.2.840.113549.1.1.1': 'RSA (rsaEncryption)', '1.2.840.113549.1.1.5': 'sha1WithRSAEncryption',
    '1.2.840.113549.1.1.11': 'sha256WithRSAEncryption', '1.2.840.113549.1.1.12': 'sha384WithRSAEncryption',
    '1.2.840.113549.1.1.13': 'sha512WithRSAEncryption', '1.2.840.113549.1.1.10': 'RSASSA-PSS',
    '1.2.840.10045.2.1': 'EC (id-ecPublicKey)', '1.2.840.10045.4.3.2': 'ecdsa-with-SHA256',
    '1.2.840.10045.4.3.3': 'ecdsa-with-SHA384', '1.2.840.10045.4.3.4': 'ecdsa-with-SHA512',
    '1.2.840.10045.3.1.7': 'P-256 (prime256v1)', '1.3.132.0.34': 'P-384 (secp384r1)',
    '1.3.132.0.35': 'P-521 (secp521r1)', '1.3.132.0.10': 'secp256k1',
    '1.3.101.112': 'Ed25519', '1.3.101.113': 'Ed448',
    '2.5.4.3': 'CN', '2.5.4.6': 'C', '2.5.4.7': 'L', '2.5.4.8': 'ST',
    '2.5.4.10': 'O', '2.5.4.11': 'OU', '2.5.4.5': 'serialNumber', '1.2.840.113549.1.9.1': 'emailAddress'
  });
  const CURVE_BITS = Object.assign(Object.create(null), {
    '1.2.840.10045.3.1.7': 256, '1.3.132.0.34': 384, '1.3.132.0.35': 521, '1.3.132.0.10': 256
  });
  const K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);
  const rr = (x, n) => (x >>> n) | (x << (32 - n));
  const hexColon = u8 => Array.from(u8, b => b.toString(16).padStart(2, '0').toUpperCase()).join(':');

  function sha256Fp(data) {
    const len = data.length, tot = Math.ceil((len + 9) / 64) * 64, pad = new Uint8Array(tot);
    pad.set(data, 0); pad[len] = 0x80;
    const dv = new DataView(pad.buffer);
    dv.setBigUint64(tot - 8, BigInt(len) * 8n, false);
    let h0 = 0x6a09e667|0, h1 = 0xbb67ae85|0, h2 = 0x3c6ef372|0, h3 = 0xa54ff53a|0;
    let h4 = 0x510e527f|0, h5 = 0x9b05688c|0, h6 = 0x1f83d9ab|0, h7 = 0x5be0cd19|0;
    const w = new Uint32Array(64);
    for (let o = 0; o < tot; o += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(o + i * 4, false);
      for (let i = 16; i < 64; i++) w[i] = (w[i-16] + (rr(w[i-15],7)^rr(w[i-15],18)^(w[i-15]>>>3)) + w[i-7] + (rr(w[i-2],17)^rr(w[i-2],19)^(w[i-2]>>>10))) | 0;
      let a=h0,b=h1,c=h2,d=h3,e=h4,f=h5,g=h6,h=h7;
      for (let i = 0; i < 64; i++) {
        const t1 = (h + (rr(e,6)^rr(e,11)^rr(e,25)) + ((e&f)^(~e&g)) + K[i] + w[i]) | 0;
        const t2 = ((rr(a,2)^rr(a,13)^rr(a,22)) + ((a&b)^(a&c)^(b&c))) | 0;
        h=g;g=f;f=e;e=(d+t1)|0;d=c;c=b;b=a;a=(t1+t2)|0;
      }
      h0=(h0+a)|0;h1=(h1+b)|0;h2=(h2+c)|0;h3=(h3+d)|0;h4=(h4+e)|0;h5=(h5+f)|0;h6=(h6+g)|0;h7=(h7+h)|0;
    }
    const out = new Uint8Array(32), ov = new DataView(out.buffer);
    [h0,h1,h2,h3,h4,h5,h6,h7].forEach((v, i) => ov.setUint32(i * 4, v >>> 0, false));
    return hexColon(out);
  }

  function parseDer(bytes, start = 0, end = bytes.length, depth = 0) {
    if (depth > MAX_DEPTH) throw new Error('ASN.1 nesting exceeds depth limit.');
    if (start + 2 > end) throw new Error('Truncated ASN.1 DER structure.');
    const tag = bytes[start], lb = bytes[start + 1];
    if ((tag & 0x1f) === 0x1f) throw new Error('High-tag ASN.1 forms are unsupported.');
    let len = lb, vs = start + 2;
    if (lb & 0x80) {
      const nb = lb & 0x7f;
      if (nb === 0 || nb > 4) throw new Error('Invalid or indefinite ASN.1 DER length.');
      if (start + 2 + nb > end) throw new Error('Truncated ASN.1 length bytes.');
      len = 0;
      for (let i = 0; i < nb; i++) len = len * 256 + bytes[start + 2 + i];
      vs = start + 2 + nb;
    }
    const ve = vs + len;
    if (ve > end || len < 0) throw new Error('ASN.1 element length exceeds buffer.');
    const children = [];
    if (tag & 0x20) {
      for (let cur = vs; cur < ve;) {
        const ch = parseDer(bytes, cur, ve, depth + 1);
        children.push(ch); cur = ch.end;
      }
    }
    return { tag, start: vs, end: ve, value: bytes.subarray(vs, ve), children };
  }

  function decodeOid(b) {
    if (!b.length) throw new Error('Empty OID.');
    const out = [Math.floor(b[0] / 40), b[0] % 40];
    let acc = 0n, cnt = 0;
    for (let i = 1; i < b.length; i++) {
      acc = (acc << 7n) | BigInt(b[i] & 0x7f);
      if (++cnt > 16) throw new Error('OID arc overflow.');
      if ((b[i] & 0x80) === 0) { out.push(acc.toString()); acc = 0n; cnt = 0; }
    }
    if (cnt) throw new Error('Unterminated OID arc.');
    return out.join('.');
  }

  function decodeStr(node) {
    if (node.tag === 0x1e) {
      let s = '';
      for (let i = 0; i + 1 < node.value.length; i += 2) s += String.fromCharCode((node.value[i] << 8) | node.value[i + 1]);
      return s;
    }
    return utf8.decode(node.value);
  }

  function decodeTime(node) {
    const raw = utf8.decode(node.value).trim();
    const isUtc = node.tag === 0x17;
    if (!isUtc && node.tag !== 0x18) throw new Error('Unexpected ASN.1 time tag.');
    const m = (isUtc ? /^(\d{2})/ : /^(\d{4})/).exec(raw);
    const rest = m && /^(\d{2})(\d{2})(\d{2})(\d{2})(\d{2})Z$/.exec(raw.slice(m[0].length));
    if (!m || !rest) throw new Error(`Invalid ASN.1 time "${raw}".`);
    const y = isUtc ? (Number(m[1]) >= 50 ? 1900 : 2000) + Number(m[1]) : Number(m[1]);
    return `${y}-${rest[1]}-${rest[2]}T${rest[3]}:${rest[4]}:${rest[5]}Z`;
  }

  function decodeName(seq) {
    if (seq.tag !== 0x30) throw new Error('Expected SEQUENCE for X.509 Name.');
    const parts = [];
    for (const rdn of seq.children) {
      if (rdn.tag !== 0x31) continue;
      for (const atv of rdn.children) {
        if (atv.tag !== 0x30 || atv.children.length < 2 || atv.children[0].tag !== 0x06) continue;
        const oid = decodeOid(atv.children[0].value);
        parts.push(`${OIDS[oid] || oid}=${decodeStr(atv.children[1])}`);
      }
    }
    return parts.join(', ') || '(empty)';
  }

  function decodeSpki(spki) {
    if (spki.tag !== 0x30 || spki.children.length < 2) throw new Error('Invalid SubjectPublicKeyInfo.');
    const [algSeq, bitStr] = spki.children;
    if (algSeq.tag !== 0x30 || !algSeq.children.length || algSeq.children[0].tag !== 0x06) {
      throw new Error('Invalid public key algorithm.');
    }
    const algOid = decodeOid(algSeq.children[0].value);
    let keySizeBits = null, curve = null;
    if (algOid === '1.2.840.113549.1.1.1' && bitStr.tag === 0x03 && bitStr.value.length > 1) {
      const rsa = parseDer(bitStr.value.subarray(1));
      if (rsa.tag === 0x30 && rsa.children[0]?.tag === 0x02) {
        let mod = rsa.children[0].value;
        while (mod.length > 1 && mod[0] === 0) mod = mod.subarray(1);
        keySizeBits = (mod.length - 1) * 8 + (32 - Math.clz32(mod[0]));
      }
    } else if (algOid === '1.2.840.10045.2.1' && algSeq.children[1]?.tag === 0x06) {
      const cOid = decodeOid(algSeq.children[1].value);
      curve = OIDS[cOid] || cOid; keySizeBits = CURVE_BITS[cOid] || null;
    } else if (algOid === '1.3.101.112') keySizeBits = 256;
    else if (algOid === '1.3.101.113') keySizeBits = 456;
    return { algorithm: OIDS[algOid] || algOid, algorithmOid: algOid, curve, keySizeBits };
  }

  function decodePemToDer(input) {
    if (typeof input !== 'string') throw new TypeError('Certificate input must be a string.');
    if (enc.encode(input).length > MAX_INPUT_BYTES) throw new Error('Certificate exceeds the 65,536 byte limit.');
    const trimmed = input.trim();
    if (!trimmed) throw new Error('Paste a PEM certificate (-----BEGIN CERTIFICATE----- …).');
    const pm = /-----BEGIN CERTIFICATE-----([\s\S]*?)-----END CERTIFICATE-----/.exec(trimmed);
    const b64 = (pm ? pm[1] : trimmed).replace(/\s+/g, '');
    if (!b64 || !/^[A-Za-z0-9+/]+={0,2}$/.test(b64)) throw new Error('Invalid PEM/Base64 certificate encoding.');
    try { return Uint8Array.from(atob(b64), c => c.charCodeAt(0)); }
    catch { throw new Error('Could not Base64-decode the certificate.'); }
  }

  function inspectCertificate(pemOrBase64) {
    const der = decodePemToDer(pemOrBase64);
    const root = parseDer(der);
    if (root.tag !== 0x30 || root.children.length < 3) throw new Error('Input is not a valid X.509 Certificate SEQUENCE.');
    const tbs = root.children[0];
    if (tbs.tag !== 0x30 || tbs.children.length < 6) throw new Error('Invalid TBSCertificate structure.');
    let idx = 0, version = 1;
    if (tbs.children[0].tag === 0xa0 && tbs.children[0].children[0]?.tag === 0x02) {
      const vb = tbs.children[0].children[0].value;
      version = (vb.length ? vb[vb.length - 1] : 0) + 1;
      idx = 1;
    }
    if (tbs.children.length < idx + 6) throw new Error('Incomplete TBSCertificate fields.');
    const [serialN, sigN, issN, valN, subN, spkiN] = tbs.children.slice(idx, idx + 6);
    if (serialN.tag !== 0x02) throw new Error('Invalid certificate serial number.');
    if (sigN.tag !== 0x30 || sigN.children[0]?.tag !== 0x06) throw new Error('Invalid signature algorithm.');
    if (valN.tag !== 0x30 || valN.children.length < 2) throw new Error('Invalid validity period.');
    const sigOid = decodeOid(sigN.children[0].value);
    return {
      version: 'v' + version,
      serialNumber: hexColon(serialN.value),
      signatureAlgorithm: OIDS[sigOid] || sigOid,
      signatureAlgorithmOid: sigOid,
      issuer: decodeName(issN),
      subject: decodeName(subN),
      notBefore: decodeTime(valN.children[0]),
      notAfter: decodeTime(valN.children[1]),
      publicKey: decodeSpki(spkiN),
      sha256Fingerprint: sha256Fp(der),
      derBytes: der.length
    };
  }

  function formatCertificate(input, mode = 'Summary') {
    const info = inspectCertificate(input);
    if (mode === 'JSON') return JSON.stringify(info, null, 2);
    const pk = info.publicKey;
    const keyDesc = [pk.algorithm, pk.curve ? `(${pk.curve})` : '', pk.keySizeBits ? `${pk.keySizeBits} bits` : ''].filter(Boolean).join(' ');
    return [
      `Version            : ${info.version}`,
      `Serial Number      : ${info.serialNumber}`,
      `Signature Algorithm: ${info.signatureAlgorithm} (${info.signatureAlgorithmOid})`,
      `Issuer             : ${info.issuer}`,
      `Subject            : ${info.subject}`,
      `Not Before (UTC)   : ${info.notBefore}`,
      `Not After  (UTC)   : ${info.notAfter}`,
      `Public Key         : ${keyDesc}`,
      `SHA-256 Fingerprint: ${info.sha256Fingerprint}`,
      `DER Size           : ${info.derBytes.toLocaleString()} bytes`
    ].join('\n');
  }

  const SAMPLE_PEM =
    '-----BEGIN CERTIFICATE-----\n' +
    'MIHxMIGkoAMCAQICAwEgJjAFBgMrZXAwLTESMBAGA1UECgwJTU1UIExvY2FsMRcw\n' +
    'FQYDVQQDDA5jYS5tbXQuaW52YWxpZDAeFw0yNjAxMDEwMDAwMDBaFw0yNzAxMDEw\n' +
    'MDAwMDBaMBYxFDASBgNVBAMMC21tdC5pbnZhbGlkMCowBQYDK2VwAyEAAAAAAAAA\n' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAwBQYDK2VwA0EAAAAAAAAAAAAAAAAA\n' +
    'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA\n' +
    'AAAAAA==\n-----END CERTIFICATE-----';

  return {
    MAX_INPUT_BYTES, parseDer, decodeOid, inspectCertificate, formatCertificate,
    panelConfig: {
      sample: SAMPLE_PEM, modes: ['Summary', 'JSON'], code: true,
      placeholder: 'Paste a PEM X.509 certificate (-----BEGIN CERTIFICATE-----)…',
      limitText: 'Up to 65,536 bytes', maxInputBytes: MAX_INPUT_BYTES, run: formatCertificate
    }
  };
}));
