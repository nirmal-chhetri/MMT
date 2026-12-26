const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dbm-to-watts converts dBm, dBW, mW, and W accurately', () => {
  const w1 = convert('30 dBm');
  assert.equal(w1.watts, 1);
  assert.equal(w1.mw, 1000);
  assert.equal(w1.dbw, 0);

  const mw1 = convert('0 dBm');
  assert.equal(mw1.mw, 1);
  assert.equal(mw1.watts, 0.001);
  assert.equal(mw1.dbw, -30);

  const fromW = convert('1 W');
  assert.equal(fromW.dbm, 30);
  assert.equal(Object.is(convert('-0 dBm').dbm, 0), true);
  assert.match(format('30 dBm'), /Watts \(W\)\s+: 1 W/);
  assert.throws(() => convert('0 W'), /greater than 0/);
  assert.throws(() => convert('-5 mW'), /greater than 0/);
  assert.throws(() => convert('<b>sample</b>'), /valid number/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
