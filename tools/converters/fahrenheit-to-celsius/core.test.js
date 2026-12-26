const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('fahrenheit-to-celsius converts accurately and checks absolute zero', () => {
  assert.equal(convert('32').celsius, 0);
  assert.equal(convert('212 F').celsius, 100);
  assert.equal(convert('-40').celsius, -40);
  assert.equal(convert('-459.67').kelvin, 0);
  assert.equal(convert('-459.67').celsius, -273.15);
  assert.equal(Object.is(convert('-0 C').celsius, 0), true);
  assert.match(format('77'), /Celsius \(°C\)\s+: 25 °C/);
  assert.throws(() => convert('-459.68'), /below absolute zero/);
  assert.throws(() => convert('-274 C'), /below absolute zero/);
  assert.throws(() => convert('-1 K'), /below absolute zero/);
  assert.throws(() => convert('<b>sample</b>'), /valid temperature/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
