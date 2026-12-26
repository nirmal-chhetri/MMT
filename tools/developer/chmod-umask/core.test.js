const test = require('node:test');
const assert = require('node:assert/strict');
const { calculateUmask, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact Unix file and directory default permissions from umask', () => {
  const u22 = calculateUmask('022');
  assert.equal(u22.fileOctal, '644');
  assert.equal(u22.fileSymbolic, '-rw-r--r--');
  assert.equal(u22.dirOctal, '755');
  assert.equal(u22.dirSymbolic, 'drwxr-xr-x');
  const u27 = calculateUmask('027');
  assert.equal(u27.fileOctal, '640');
  assert.equal(u27.dirOctal, '750');
  const u77 = calculateUmask('0077');
  assert.equal(u77.fileOctal, '600');
  assert.equal(u77.dirOctal, '700');
});
test('rejects invalid octal umasks and oversized input', () => {
  assert.throws(() => calculateUmask('088'), /between 000 and 777/);
  assert.throws(() => calculateUmask('0'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
