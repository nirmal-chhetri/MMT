const test = require('node:test');
const assert = require('node:assert/strict');
const { fromOctal, fromSymbolic, fromBits, MAX_INPUT_BYTES } = require('./core.js');

test('converts bidirectionally between octal, symbolic, and permission bits', () => {
  const r755 = fromOctal('755');
  assert.equal(r755.octal, '755');
  assert.equal(r755.symbolic, 'rwxr-xr-x');
  assert.equal(r755.command, 'chmod 755');
  assert.deepEqual(r755.bits, {
    owner: { r: true, w: true, x: true },
    group: { r: true, w: false, x: true },
    other: { r: true, w: false, x: true }
  });

  const fromSym = fromSymbolic('-rw-r--r--');
  assert.equal(fromSym.octal, '644');
  assert.equal(fromSym.symbolic, 'rw-r--r--');
  assert.equal(fromSym.command, 'chmod 644');

  const fromB = fromBits({ owner: { r: true, w: true, x: false }, group: { r: false, w: false, x: false }, other: { r: false, w: false, x: false } });
  assert.equal(fromB.octal, '600');
  assert.equal(fromOctal('0000').symbolic, '---------');
  assert.equal(fromOctal('0777').symbolic, 'rwxrwxrwx');
});

test('rejects invalid octal/symbolic inputs and enforces 256 byte cap', () => {
  assert.throws(() => fromOctal('888'), /between 000 and 777/);
  assert.throws(() => fromOctal('4755'), /between 000 and 777/);
  assert.throws(() => fromOctal('75'), /between 000 and 777/);
  assert.throws(() => fromSymbolic('rwx'), /9 symbolic characters/);
  assert.throws(() => fromSymbolic('xrwr-xr-x'), /9 symbolic characters/);
  assert.throws(() => fromOctal('7'.repeat(MAX_INPUT_BYTES + 1)), /256 byte limit/);
});
