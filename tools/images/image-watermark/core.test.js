const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('validateWatermarkOptions accepts valid settings and rejects invalid inputs', () => {
  assert.deepEqual(
    core.validateWatermarkOptions({ text: ' © Demo ', opacity: 40, angle: -30, fontSize: 36 }),
    { text: '© Demo', opacity: 40, angle: -30, fontSize: 36 }
  );
  assert.throws(() => core.validateWatermarkOptions({ text: '   ', opacity: 40, angle: 0, fontSize: 24 }), /watermark text/i);
  assert.throws(() => core.validateWatermarkOptions({ text: 'OK', opacity: 5, angle: 0, fontSize: 24 }), /Opacity/);
  assert.throws(() => core.validateWatermarkOptions({ text: 'OK', opacity: 50, angle: 90, fontSize: 24 }), /Angle/);
  assert.throws(() => core.validateWatermarkOptions({ text: 'OK', opacity: 50, angle: 0, fontSize: 4 }), /Font size/);
});

test('computeWatermarkPlacements positions corners, center and tiled grids', () => {
  const c = core.computeWatermarkPlacements(1000, 500, 'center');
  assert.equal(c.length, 1);
  assert.equal(c[0].x, 500);
  assert.equal(c[0].y, 250);

  const br = core.computeWatermarkPlacements(1000, 500, 'bottom-right');
  assert.equal(br[0].align, 'right');
  assert.equal(br[0].baseline, 'bottom');

  const tiled = core.computeWatermarkPlacements(800, 600, 'tiled', 200);
  assert.ok(tiled.length >= 6);
  assert.throws(() => core.computeWatermarkPlacements(0, 500, 'center'), /positive/);
});
