const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('filters or transliterates text down to clean printable ASCII', () => {
  assert.equal(run('“Café” 🚀', 'Transliterate then keep ASCII'), '"Cafe"');
  assert.equal(run('Café 🚀', 'Strip all non-ASCII strictly'), 'Caf');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
