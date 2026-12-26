const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('applies MLA 9th and APA 7th title capitalization rules', () => {
  assert.equal(run('a guide into the void: an overview', 'MLA 9th Edition'), 'A Guide into the Void: An Overview');
  assert.equal(run('a guide into the void', 'APA 7th Edition (4+ letters cap)'), 'A Guide Into the Void');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
