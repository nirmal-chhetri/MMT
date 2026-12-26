const test = require('node:test');
const assert = require('node:assert/strict');
const { calculate, format, MAX_INPUT_BYTES } = require('./core.js');

test('vat-gst supports country presets and add/remove modes', () => {
  const uk = calculate('100, UK');
  assert.equal(uk.rate, 20);
  assert.equal(uk.add.gross, 120);

  const rem = calculate('120, UK', 'Remove VAT / GST');
  assert.equal(rem.remove.net, 100);
  assert.equal(rem.remove.tax, 20);

  assert.match(format('100, UK'), /Gross total\s+: 120\.00/);
  assert.throws(() => calculate('-5, 20%'), /cannot be negative/);
  assert.throws(() => calculate('<b>sample</b>'), /Enter 2 values/);
  assert.throws(() => calculate('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
