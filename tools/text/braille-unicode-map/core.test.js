const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('encodes and decodes Grade-1 Unicode Braille round-trip cleanly', () => {
  const b = run('hello 42', 'Text to Grade-1 Braille');
  assert.equal(b, '⠓⠑⠇⠇⠕⠀⠼⠙⠃');
  assert.equal(run(b, 'Braille to ASCII text'), 'hello 42');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
