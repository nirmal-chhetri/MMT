const test = require('node:test');
const assert = require('node:assert/strict');
const { decodeChmod, MAX_INPUT_BYTES } = require('./core.js');
test('decodes 3- and 4-digit octal modes including SUID/SGID/sticky bits', () => {
  assert.equal(decodeChmod('755').symbolic, 'rwxr-xr-x');
  assert.equal(decodeChmod('4755').symbolic, 'rwsr-xr-x');
  assert.equal(decodeChmod('1777').symbolic, 'rwxrwxrwt');
  assert.equal(decodeChmod('ssh').rows[0].octal, '0600');
});
test('rejects invalid octal digits and oversized input', () => {
  assert.throws(() => decodeChmod('888'), /No chmod preset/);
  assert.throws(() => decodeChmod('7'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
