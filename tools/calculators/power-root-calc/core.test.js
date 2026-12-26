const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('power-root-calc computes powers and real odd/even roots', () => {
  assert.equal(calculate('2, 10').result, 1024);
  assert.equal(calculate('-27, 3', 'Nth Root (value, rootIndex)').result, -3);
  assert.equal(Object.is(calculate('-0, 3').result, 0), true);
  assert.match(format('2, 10'), /Result\s+: 1024/);
  assert.throws(() => calculate('-16, 2', 'Nth Root (value, rootIndex)'), /not real/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 numbers/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
});
