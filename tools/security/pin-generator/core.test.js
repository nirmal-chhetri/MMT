const test = require('node:test');
const assert = require('node:assert/strict');
const { generatePins, isWeakPin } = require('./core.js');
test('generates CSPRNG numeric PINs of requested length and filters weak sequences', () => {
  const pins = generatePins('6, 10', 'Avoid repeats/sequences').split('\n');
  assert.equal(pins.length, 10);
  for (const p of pins) {
    assert.match(p, /^\d{6}$/);
    assert.equal(isWeakPin(p), false);
  }
  assert.equal(isWeakPin('111111'), true);
  assert.equal(isWeakPin('123456'), true);
  assert.equal(isWeakPin('987654'), true);
  assert.equal(isWeakPin('482910'), false);
});
test('rejects invalid lengths and counts', () => {
  assert.throws(() => generatePins('3, 5'), /between 4 and 16/);
  assert.throws(() => generatePins('6, 51'), /between 1 and 50/);
});
