const test = require('node:test');
const assert = require('node:assert/strict');
const core = require('./core.js');

test('clampVolume enforces safety cap [0, 0.5] and panForChannel maps L/C/R', () => {
  assert.equal(core.clampVolume(0.9), 0.5);
  assert.equal(core.clampVolume(-0.2), 0);
  assert.equal(core.clampVolume(0.25), 0.25);
  assert.equal(core.panForChannel('left'), -1);
  assert.equal(core.panForChannel('right'), 1);
  assert.equal(core.panForChannel('center'), 0);
});

test('sweepFrequencyAt follows logarithmic progression from 20 Hz to 20 kHz', () => {
  assert.equal(core.sweepFrequencyAt(0, 20, 20000), 20);
  assert.equal(core.sweepFrequencyAt(1, 20, 20000), 20000);
  // Geometric midpoint of 20 and 20000 is ~632 Hz
  assert.equal(core.sweepFrequencyAt(0.5, 20, 20000), 632);
  assert.equal(core.TONE_PRESETS.length, 4);
});
