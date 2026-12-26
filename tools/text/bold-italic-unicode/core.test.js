const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('converts ASCII to Unicode mathematical bold, italic, and monospace', () => {
  assert.equal(run('Ab1', 'Sans-Serif Bold'), String.fromCodePoint(0x1D5D4, 0x1D5EF, 0x1D7ED));
  assert.equal(run('h', 'Serif Italic'), '\u210E');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
