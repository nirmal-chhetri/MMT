const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const { generateHtpasswd, MAX_INPUT_BYTES } = require('./core.js');
test('matches Node crypto SHA-1 for both {SHA} and salted {SSHA} htpasswd entries', () => {
  const shaLine = generateHtpasswd('alice:secret123', '{SHA} legacy').split('\n')[0];
  const expectedSha = 'alice:{SHA}' + crypto.createHash('sha1').update('secret123', 'utf8').digest('base64');
  assert.equal(shaLine, expectedSha);
  const saltHex = '0102030405060708';
  const sshaLine = generateHtpasswd('alice:secret123:' + saltHex, '{SSHA} salted (recommended)').split('\n')[0];
  const saltBuf = Buffer.from(saltHex, 'hex');
  const dig = crypto.createHash('sha1').update(Buffer.concat([Buffer.from('secret123', 'utf8'), saltBuf])).digest();
  assert.equal(sshaLine, 'alice:{SSHA}' + Buffer.concat([dig, saltBuf]).toString('base64'));
});
test('rejects invalid usernames, empty passwords, and oversized input', () => {
  assert.throws(() => generateHtpasswd('bad user:pass'), /without whitespace/);
  assert.throws(() => generateHtpasswd('alice:'), /cannot be empty/);
  assert.throws(() => generateHtpasswd('a:' + 'x'.repeat(MAX_INPUT_BYTES)), /4,096 byte limit/);
});
