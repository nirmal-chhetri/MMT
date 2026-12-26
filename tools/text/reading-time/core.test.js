const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('estimates reading and speaking times accurately', () => {
  const text = Array(200).fill('word').join(' ');
  assert.match(run(text, 'All speeds'), /Avg reading \(200w\):\s+1 min 0 sec/);
  assert.match(run(text, 'Speaking script'), /Words:\s+200/);
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
