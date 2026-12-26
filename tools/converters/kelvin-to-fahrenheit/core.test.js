const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('kelvin-to-fahrenheit: converts C, F, and K accurately with absolute-zero guards', () => {
  assert.equal(convert('0 C').kelvin, 273.15);
  assert.equal(convert('273.15 K').celsius, 0);
  assert.equal(convert('32 F').kelvin, 273.15);
  assert.equal(convert('0 K').celsius, -273.15);
  assert.equal(convert('0 K').fahrenheit, -459.67);
  assert.equal(Object.is(convert('-0 C').celsius, 0), true);
  assert.ok(format("300 K").includes('Kelvin'));
  assert.throws(() => convert('-274 C'), /below absolute zero/);
  assert.throws(() => convert('-460 F'), /below absolute zero/);
  assert.throws(() => convert('-1 K'), /below absolute zero/);
  assert.throws(() => convert('<b>sample</b>'), /valid temperature/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
