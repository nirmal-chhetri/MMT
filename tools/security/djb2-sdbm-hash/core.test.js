const test = require('node:test');
const assert = require('node:assert/strict');
const { computeDjb2Sdbm, MAX_INPUT_BYTES } = require('./core.js');
test('computes exact DJB2 and SDBM 32-bit unsigned hashes', () => {
  assert.equal(computeDjb2Sdbm('').djb2Dec, 5381);
  assert.equal(computeDjb2Sdbm('hello').djb2Dec, 261238937);
  assert.equal(computeDjb2Sdbm('hello').sdbmDec, 684824882);
  assert.throws(() => computeDjb2Sdbm('a'.repeat(MAX_INPUT_BYTES + 1)), /400,000 byte limit/);
});
