const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('generates acronyms skipping stop words and dotted initials', () => {
  assert.equal(run('United States of America'), 'USA');
  assert.equal(run('United States of America', 'All-word initials'), 'USOA');
  assert.equal(run('Ada Lovelace', 'Dotted initials (A.B.C.)'), 'A.L.');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
