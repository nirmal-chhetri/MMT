const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('resistor-color-code decodes 4/5 bands and encodes ohms accurately', () => {
  const b4 = calculate('yellow, violet, brown, gold');
  assert.equal(b4.ohms, 470);
  assert.equal(b4.tolerancePct, 5);

  const b5 = calculate('red, violet, green, brown, brown');
  assert.equal(b5.ohms, 2750);
  assert.equal(b5.tolerancePct, 1);

  const enc = calculate('4.7k');
  assert.deepEqual(enc.band4, ['yellow', 'violet', 'red', 'gold']);

  assert.match(format('yellow, violet, brown, gold'), /470 Ω ±5%/);
  assert.throws(() => calculate('pink, black, red, gold'), /Invalid digit color/);
  assert.throws(() => calculate('<b>sample</b>'), /4 or 5 color bands/);
  assert.throws(() => calculate('a'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
