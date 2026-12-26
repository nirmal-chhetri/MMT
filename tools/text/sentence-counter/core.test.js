const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('counts sentences, paragraphs, and lists sentences cleanly', () => {
  const out = run('One two. Three!\n\nFour five six?');
  assert.match(out, /Sentences:\s+3/);
  assert.match(out, /Paragraphs:\s+2/);
  assert.equal(run('Hi. Bye!', 'List sentences'), '1. Hi.\n2. Bye!');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
