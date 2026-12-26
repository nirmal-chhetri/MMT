(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else {
    root.MMT = root.MMT || {};
    root.MMT.cores = root.MMT.cores || {};
    root.MMT.cores["x509-oid-lookup"] = factory();
  }
}(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const MAX_INPUT_BYTES = 512;
  const enc = new TextEncoder();
  const ROWS = [["2.5.4.3","CN","Common Name (subject / issuer)"],["2.5.4.10","O","Organization Name"],["2.5.4.11","OU","Organizational Unit"],["2.5.4.6","C","Country Name (2-letter ISO 3166)"],["2.5.29.17","subjectAltName","SAN extension (DNS, IP, URI, email)"],["2.5.29.19","basicConstraints","CA boolean & pathLenConstraint"],["2.5.29.15","keyUsage","Digital Signature, Key Encipherment, CertSign"],["2.5.29.37","extKeyUsage","Extended Key Usage extension"],["1.3.6.1.5.5.7.3.1","serverAuth","TLS Web Server Authentication EKU"],["1.3.6.1.5.5.7.3.2","clientAuth","TLS Web Client Authentication EKU"],["1.3.6.1.5.5.7.3.3","codeSigning","Code Signing EKU"],["1.2.840.113549.1.1.1","rsaEncryption","RSA public key algorithm"],["1.2.840.113549.1.1.11","sha256WithRSA","RSA signature with SHA-256"],["1.2.840.10045.2.1","ecPublicKey","Elliptic Curve public key"],["1.2.840.10045.3.1.7","prime256v1 (P-256)","NIST P-256 / secp256r1 curve"],["1.3.132.0.34","secp384r1 (P-384)","NIST P-384 curve"],["1.2.840.10045.4.3.2","ecdsa-with-SHA256","ECDSA signature with SHA-256"],["1.3.101.112","id-Ed25519","EdDSA Ed25519 signature algorithm"],["1.3.101.110","id-X25519","X25519 Diffie-Hellman key agreement"]];
  function lookup(query) {
    if (typeof query !== 'string') throw new TypeError('Query must be a string.');
    if (enc.encode(query).length > MAX_INPUT_BYTES) throw new Error('Query exceeds the 512 byte limit.');
    const q = query.trim().toLowerCase().replace(/×/g, 'x');
    if (!q) return ROWS;
    const hits = ROWS.filter(r => r.join(' ').toLowerCase().replace(/×/g, 'x').includes(q));
    if (!hits.length) throw new Error(`No entry matches "${query.trim()}".`);
    return hits;
  }
  function run(input, mode = 'Search') {
    const list = mode === 'Show all' ? ROWS : lookup(input);
    if (mode === 'JSON') return JSON.stringify(list, null, 2);
    return ["OID               SHORT NAME          DESCRIPTION", ...list.map(r => r[0].padEnd(16) + '  ' + r[1].padEnd(18) + '  ' + (r[2] || ''))].join('\n');
  }
  return { MAX_INPUT_BYTES, ROWS, lookup, run, panelConfig: {
    sample: "ed25519", modes: ['Search', 'Show all', 'JSON'], code: true,
    placeholder: "Search OID (2.5.4.3, 1.3.101.112, sha256, serverAuth, p-256)…", limitText: 'Up to 512 bytes · 100% offline', maxInputBytes: MAX_INPUT_BYTES, run
  } };
}));
