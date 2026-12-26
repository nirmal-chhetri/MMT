const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { inspectCertificate, formatCertificate, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

// Minimal ASN.1 DER builder for deterministic synthetic test certificates (zero network/external files).
function derLen(n) {
  if (n < 128) return [n];
  const bytes = [];
  let v = n;
  while (v > 0) { bytes.unshift(v & 0xff); v >>>= 8; }
  return [0x80 | bytes.length, ...bytes];
}
function tlv(tag, body) {
  const arr = body instanceof Uint8Array ? [...body] : body;
  return new Uint8Array([tag, ...derLen(arr.length), ...arr]);
}
function concat(...parts) {
  const total = parts.reduce((s, p) => s + p.length, 0);
  const out = new Uint8Array(total);
  let off = 0;
  for (const p of parts) { out.set(p, off); off += p.length; }
  return out;
}
function oid(bytes) { return tlv(0x06, bytes); }
function utf8Str(s) { return tlv(0x0c, new TextEncoder().encode(s)); }
function rdn(oidBytes, val) { return tlv(0x31, tlv(0x30, concat(oid(oidBytes), utf8Str(val)))); }
function toPem(der) {
  const b64 = Buffer.from(der).toString('base64').match(/.{1,64}/g).join('\n');
  return `-----BEGIN CERTIFICATE-----\n${b64}\n-----END CERTIFICATE-----`;
}

function buildSyntheticCert({ pubKeyAlg = 'ed25519' } = {}) {
  const OID_ED25519 = [0x2b, 0x65, 0x70];
  const OID_RSA = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x01];
  const OID_SHA256_RSA = [0x2a, 0x86, 0x48, 0x86, 0xf7, 0x0d, 0x01, 0x01, 0x0b];
  const OID_EC = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x02, 0x01];
  const OID_P256 = [0x2a, 0x86, 0x48, 0xce, 0x3d, 0x03, 0x01, 0x07];
  const OID_CN = [0x55, 0x04, 0x03];
  const OID_O = [0x55, 0x04, 0x0a];

  const version = tlv(0xa0, tlv(0x02, [0x02])); // v3
  const serial = tlv(0x02, [0x01, 0xab, 0xcd]);
  const sigAlg = pubKeyAlg === 'rsa'
    ? tlv(0x30, concat(oid(OID_SHA256_RSA), tlv(0x05, [])))
    : tlv(0x30, oid(OID_ED25519));
  const issuer = tlv(0x30, concat(rdn(OID_O, 'MMT Test CA'), rdn(OID_CN, 'ca.mmt.invalid')));
  const validity = tlv(0x30, concat(
    tlv(0x17, new TextEncoder().encode('260101000000Z')),
    tlv(0x18, new TextEncoder().encode('20301231235959Z'))
  ));
  const subject = tlv(0x30, rdn(OID_CN, 'app.mmt.invalid'));

  let spki;
  if (pubKeyAlg === 'rsa') {
    const mod = new Uint8Array(257);
    mod[0] = 0x00; mod[1] = 0x80; // 2048-bit positive INTEGER
    const rsaPub = tlv(0x30, concat(tlv(0x02, mod), tlv(0x02, [0x01, 0x00, 0x01])));
    spki = tlv(0x30, concat(tlv(0x30, concat(oid(OID_RSA), tlv(0x05, []))), tlv(0x03, concat(new Uint8Array([0]), rsaPub))));
  } else if (pubKeyAlg === 'ec') {
    spki = tlv(0x30, concat(tlv(0x30, concat(oid(OID_EC), oid(OID_P256))), tlv(0x03, new Uint8Array(66))));
  } else {
    spki = tlv(0x30, concat(tlv(0x30, oid(OID_ED25519)), tlv(0x03, new Uint8Array(33))));
  }

  const tbs = tlv(0x30, concat(version, serial, sigAlg, issuer, validity, subject, spki));
  const sigVal = tlv(0x03, new Uint8Array(65));
  return tlv(0x30, concat(tbs, sigAlg, sigVal));
}

test('inspects synthetic X.509 v3 DER/PEM certs across RSA, EC P-256, and Ed25519 and matches Node SHA-256', () => {
  const rsaDer = buildSyntheticCert({ pubKeyAlg: 'rsa' });
  const expectedFp = crypto.createHash('sha256').update(rsaDer).digest('hex').toUpperCase().match(/../g).join(':');
  const info = inspectCertificate(toPem(rsaDer));

  assert.equal(info.version, 'v3');
  assert.equal(info.serialNumber, '01:AB:CD');
  assert.equal(info.signatureAlgorithm, 'sha256WithRSAEncryption');
  assert.equal(info.issuer, 'O=MMT Test CA, CN=ca.mmt.invalid');
  assert.equal(info.subject, 'CN=app.mmt.invalid');
  assert.equal(info.notBefore, '2026-01-01T00:00:00Z');
  assert.equal(info.notAfter, '2030-12-31T23:59:59Z');
  assert.equal(info.publicKey.keySizeBits, 2048);
  assert.equal(info.sha256Fingerprint, expectedFp);

  const ecInfo = inspectCertificate(toPem(buildSyntheticCert({ pubKeyAlg: 'ec' })));
  assert.equal(ecInfo.publicKey.curve, 'P-256 (prime256v1)');
  assert.equal(ecInfo.publicKey.keySizeBits, 256);

  const edInfo = inspectCertificate(toPem(buildSyntheticCert({ pubKeyAlg: 'ed25519' })));
  assert.equal(edInfo.publicKey.algorithm, 'Ed25519');
  assert.equal(edInfo.publicKey.keySizeBits, 256);

  assert.match(formatCertificate(toPem(rsaDer), 'Summary'), /SHA-256 Fingerprint/);
  assert.equal(JSON.parse(formatCertificate(toPem(rsaDer), 'JSON')).version, 'v3');
});

test('built-in panelConfig.sample parses cleanly and malformed/oversized inputs are rejected', () => {
  const sampleSummary = panelConfig.run(panelConfig.sample, 'Summary');
  assert.match(sampleSummary, /Subject\s+: CN=mmt\.invalid/);

  assert.throws(() => inspectCertificate('not-base64!!!'), /Invalid PEM\/Base64/);
  assert.throws(() => inspectCertificate(Buffer.from([0x30, 0x80, 0x00, 0x00]).toString('base64')), /indefinite/);
  assert.throws(() => inspectCertificate(Buffer.from([0x30, 0x10, 0x02, 0x01]).toString('base64')), /exceeds buffer/);
  assert.throws(() => inspectCertificate('A'.repeat(MAX_INPUT_BYTES + 1)), /65,536 byte limit/);
});
