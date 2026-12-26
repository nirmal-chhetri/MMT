const test = require('node:test');
const assert = require('node:assert/strict');
const { run, MAX_INPUT_BYTES, panelConfig } = require('./core.js');

test('extracts ISO, numeric, and written dates from prose', () => {
  const s = 'Dates: 2026-05-14, 06/01/2026, Dec 24, 2026, 2026-05-14.';
  assert.equal(run(s, 'All dates (unique)'), '2026-05-14\n06/01/2026\nDec 24, 2026');
  assert.equal(run(s, 'ISO YYYY-MM-DD only'), '2026-05-14\n2026-05-14');
});

test('enforces byte limits, type safety, and sample execution', () => {
  assert.ok(run(panelConfig.sample, panelConfig.modes[0]).length > 0);
  assert.throws(() => run('a'.repeat(MAX_INPUT_BYTES + 1)), /byte limit/);
  assert.throws(() => run(null), TypeError);
});
