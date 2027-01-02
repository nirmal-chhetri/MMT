const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('formatClock formats MM:SS accurately and clamps negatives', () => {
  assert.equal(core.formatClock(25 * 60000), '25:00');
  assert.equal(core.formatClock(61001), '01:02');
  assert.equal(core.formatClock(0), '00:00');
  assert.equal(core.formatClock(-500), '00:00');
});

test('nextPhase transitions focus -> short/long -> focus across 4 cycles', () => {
  assert.deepEqual(core.nextPhase('focus', 0, 4), { phase: 'short', completedFocus: 1 });
  assert.deepEqual(core.nextPhase('short', 1, 4), { phase: 'focus', completedFocus: 1 });
  assert.deepEqual(core.nextPhase('focus', 3, 4), { phase: 'long', completedFocus: 4 });
  assert.deepEqual(core.nextPhase('long', 4, 4), { phase: 'focus', completedFocus: 4 });
});

test('PRESETS provides classic, deep and sprint intervals', () => {
  assert.equal(core.PRESETS.classic.focusMin, 25);
  assert.equal(core.PRESETS.deep.focusMin, 50);
  assert.equal(core.PRESETS.sprint.focusMin, 15);
});
