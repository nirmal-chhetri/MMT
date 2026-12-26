const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('hat-size-convert converts cm, inches, US fitted, and UK fitted accurately', () => {
  const r = convert('58 cm');
  assert.equal(r.usFitted, '7 1/4');
  assert.equal(r.ukFitted, '7 1/8');
  assert.equal(r.label, 'M');
  assert.ok(Math.abs(convert('7 1/4 US').cm - 57.8) < 0.2);
  assert.match(format('58 cm'), /7 1\/4/);
  assert.throws(() => convert('30 cm'), /out of adult range/);
  assert.throws(() => convert('<b>sample</b>'), /valid hat size/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
