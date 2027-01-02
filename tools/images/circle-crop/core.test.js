const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('computeSquareCrop centers square region and respects zoom and pan', () => {
  const c = core.computeSquareCrop(1000, 600, 1, 0, 0);
  assert.deepEqual(c, { sx: 200, sy: 0, side: 600 });

  const right = core.computeSquareCrop(1000, 600, 1, 1, 0);
  assert.equal(right.sx, 400);
  assert.equal(right.sy, 0);

  const zoomed = core.computeSquareCrop(1000, 600, 2, 0, 0);
  assert.equal(zoomed.side, 300);
  assert.equal(zoomed.sx, 350);
  assert.equal(zoomed.sy, 150);

  assert.throws(() => core.computeSquareCrop(0, 600), /positive/);
});

test('validateAvatarOptions enforces size, borderWidth and hex color', () => {
  assert.deepEqual(
    core.validateAvatarOptions({ size: 512, borderWidth: 8, borderColor: '#112233' }),
    { size: 512, borderWidth: 8, borderColor: '#112233' }
  );
  assert.equal(core.validateAvatarOptions({ size: 256, borderWidth: 0, borderColor: 'invalid' }).borderColor, '#2563eb');
  assert.throws(() => core.validateAvatarOptions({ size: 32, borderWidth: 0 }), /64 and 2048/);
  assert.throws(() => core.validateAvatarOptions({ size: 512, borderWidth: 90 }), /0 and 64/);
});
