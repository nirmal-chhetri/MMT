const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('oven-temp-gas-mark converts C, F, Fan C, and Gas Mark accurately', () => {
  const r = convert('180 C');
  assert.equal(r.fanCelsius, 160);
  assert.equal(r.fahrenheit, 356);
  assert.equal(r.gasMark, '4');
  assert.equal(convert('Gas Mark 6').celsius, 200);
  assert.match(format('180 C'), /Gas Mark 4/);
  assert.throws(() => convert('20 C'), /50 °C/);
  assert.throws(() => convert('<b>sample</b>'), /valid oven temp/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
