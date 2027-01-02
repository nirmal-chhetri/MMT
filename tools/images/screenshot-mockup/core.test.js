const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('PRESET_BACKGROUNDS exposes 6 curated presets', () => {
  assert.equal(core.PRESET_BACKGROUNDS.length, 6);
  for (const p of core.PRESET_BACKGROUNDS) {
    assert.match(p.from, /^#[0-9a-f]{6}$/i);
    assert.match(p.to, /^#[0-9a-f]{6}$/i);
  }
});

test('computeMockupFrame computes chrome bar, padding and fixed aspect framing', () => {
  const auto = core.computeMockupFrame(1000, 500, { padding: 50, radius: 16, aspect: 'auto', chrome: true });
  assert.equal(auto.barH, 30);
  assert.equal(auto.canvasW, 1100);
  assert.equal(auto.canvasH, 630);
  assert.equal(auto.imgY, auto.cardY + 30);

  const sq = core.computeMockupFrame(1000, 500, { padding: 50, aspect: '1:1', chrome: false });
  assert.equal(sq.canvasW, 1100);
  assert.equal(sq.canvasH, 1100);
  assert.equal(sq.cardY, 300);
  assert.throws(() => core.computeMockupFrame(-10, 500), /positive/);
});
