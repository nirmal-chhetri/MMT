const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts ASCII to fullwidth and back to halfwidth cleanly', () => {
  const fw = run('Hi 1!', 'To Fullwidth (ＡＢＣ)');
  assert.equal(fw, 'Ｈｉ\u3000１！');
  assert.equal(run(fw, 'To Halfwidth (ABC)'), 'Hi 1!');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
