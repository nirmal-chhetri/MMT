const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('shoe-size converts US Men, US Women, UK, EU, and cm accurately', () => {
  const r = convert('9');
  assert.equal(r.usMen, 9);
  assert.equal(r.usWomen, 10.5);
  assert.equal(r.uk, 8);
  assert.equal(r.eu, 42);
  assert.equal(r.cm, 26.2);

  assert.equal(convert('42 EU').usMen, 9);
  assert.equal(convert('25.4 cm').usMen, 8);
  assert.match(format('10'), /EU\s+: 43/);
  assert.throws(() => convert('0'), /positive number/);
  assert.throws(() => convert('99 EU'), /out of standard range/);
  assert.throws(() => convert('<b>sample</b>'), /valid shoe size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
