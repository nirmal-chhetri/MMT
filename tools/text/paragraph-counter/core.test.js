const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('counts paragraphs and computes word statistics accurately', () => {
  const out = run('One two.\n\nThree four five six.');
  assert.match(out, /Paragraphs:\s+2/);
  assert.match(out, /Total words:\s+6/);
  assert.match(out, /Avg words\/paragraph:\s+3\.0/);
  assert.match(run('A\n\nB', 'Numbered paragraphs'), /\[1\] A\n\n\[2\] B/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
