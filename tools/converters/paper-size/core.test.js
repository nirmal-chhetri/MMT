const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('paper-size returns exact mm, inches, and 300 DPI pixel sizes', () => {
  const a4 = convert('A4');
  assert.deepEqual(a4.mm, [210, 297]);
  assert.deepEqual(a4.px300, [2480, 3508]);

  const letter = convert('Letter');
  assert.deepEqual(letter.inches, [8.5, 11]);
  assert.deepEqual(letter.px300, [2550, 3300]);

  const land = convert('A4', 'Landscape');
  assert.deepEqual(land.mm, [297, 210]);
  assert.match(format('A4'), /2480 × 3508 px/);
  assert.throws(() => convert('A99'), /Unknown paper size/);
  assert.throws(() => convert('<b>sample</b>'), /Unknown paper size/);
  assert.throws(() => convert('A'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
