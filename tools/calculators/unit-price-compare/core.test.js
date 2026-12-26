const test = require('node:test');
const assert = require('node:assert/strict');
const { compare, format, MAX_INPUT_BYTES } = require('./core.js');

test('unit-price-compare ranks mixed metric/imperial units and computes savings', () => {
  const r = compare('Small: $4.99 / 500g\nLarge: $7.49 / 1kg\nBulk: $12.99 / 1.5kg');
  assert.equal(r.best.label, 'Large');
  assert.equal(r.best.unitPrice, 0.749);
  assert.ok(r.savingsPct > 24 && r.savingsPct < 26);

  assert.match(format('A: $4 / 500g\nB: $6 / 1kg'), /Best value\s+: B/);
  assert.throws(() => compare('A: $4 / 500g\nB: $4 / 1L'), /compatible units/);
  assert.throws(() => compare('<b>sample</b>'), /at least 2 items/);
  assert.throws(() => compare('A: $1 / 1g\n'.repeat(250)), /2,048 byte limit/);
});
