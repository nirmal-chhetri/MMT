const test = require('node:test');
const assert = require('node:assert/strict');
const { convert, format, MAX_INPUT_BYTES } = require('./core.js');

test('dpi-ppi calculates screen PPI and print dimensions accurately', () => {
  const s = convert('1920x1080, 24');
  assert.equal(s.ppi, 91.79);
  assert.equal(s.aspect, '16:9');
  assert.equal(s.megapixels, 2.07);

  const p = convert('3000x2400 @ 300');
  assert.equal(p.widthIn, 10);
  assert.equal(p.heightIn, 8);
  assert.equal(p.widthMm, 254);

  assert.match(format('1920x1080, 24'), /91\.79 PPI/);
  assert.throws(() => convert('1920x1080, 0'), /greater than 0/);
  assert.throws(() => convert('<b>sample</b>'), /width x height/);
  assert.throws(() => convert('1'.repeat(MAX_INPUT_BYTES + 1)), /512 byte limit/);
});
