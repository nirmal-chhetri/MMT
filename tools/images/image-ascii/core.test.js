const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('pixelsToAscii maps black/white luminance to ramp extremes and honors invert', () => {
  const rgba = new Uint8Array([
    0, 0, 0, 255,       // black
    255, 255, 255, 255, // white
    255, 255, 255, 255, // white
    0, 0, 0, 255        // black
  ]);
  const normal = core.pixelsToAscii(rgba, 2, 2, { ramp: 'minimal', invert: false });
  assert.equal(normal, '# \n #');
  const inv = core.pixelsToAscii(rgba, 2, 2, { ramp: 'minimal', invert: true });
  assert.equal(inv, ' #\n# ');
  assert.throws(() => core.pixelsToAscii(rgba, 0, 2), /positive/);
});
