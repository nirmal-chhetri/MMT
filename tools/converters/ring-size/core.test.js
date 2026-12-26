const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('ring-size converts US, UK, EU/ISO, and diameter mm accurately', () => {
  const r = convert('7');
  assert.equal(r.us, 7);
  assert.equal(r.uk, 'N');
  assert.ok(Math.abs(r.diameterMm - 17.32) < 0.05);
  assert.ok(Math.abs(r.eu - 54.4) < 0.2);

  assert.equal(convert('N UK').uk, 'N');
  assert.equal(convert('17.32 mm').us, 7);
  assert.match(format('7'), /UK \/ AU\s+: N/);
  assert.throws(() => convert('0'), /positive/);
  assert.throws(() => convert('50 mm'), /out of standard range/);
  assert.throws(() => convert('<b>sample</b>'), /valid ring size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
