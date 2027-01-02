const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('computeStitchLayout aligns images horizontally and vertically with gaps', () => {
  const h = core.computeStitchLayout([{ w: 400, h: 200 }, { w: 400, h: 400 }], 'horizontal', 'match', 10);
  assert.equal(h.height, 200);
  assert.equal(h.width, 610);
  assert.deepEqual(h.placements[0], { x: 0, y: 0, w: 400, h: 200 });
  assert.deepEqual(h.placements[1], { x: 410, y: 0, w: 200, h: 200 });

  const v = core.computeStitchLayout([{ w: 400, h: 200 }, { w: 200, h: 200 }], 'vertical', 'center', 20);
  assert.equal(v.width, 400);
  assert.equal(v.height, 420);
  assert.deepEqual(v.placements[1], { x: 100, y: 220, w: 200, h: 200 });
});

test('computeStitchLayout clamps oversized canvases to MAX_AXIS and validates counts', () => {
  const wide = core.computeStitchLayout([{ w: 6000, h: 1000 }, { w: 6000, h: 1000 }], 'horizontal', 'start', 0);
  assert.ok(wide.width <= core.MAX_AXIS);
  assert.ok(wide.height <= core.MAX_AXIS);
  assert.throws(() => core.computeStitchLayout([]), /1 and 12/);
  assert.throws(() => core.computeStitchLayout([{ w: 0, h: 100 }]), /positive/);
});
